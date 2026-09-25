"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import type { Profile } from "@/types/database";

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  updateUsername: (newName: string) => Promise<boolean>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  refreshProfile: async () => {},
  updateUsername: async () => false,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

interface AuthGuardProps {
  children: React.ReactNode;
  requireAuth?: boolean;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();

  const fetchProfile = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (!error && data) {
        setProfile(data as Profile);
      }
    } catch (err) {
      console.error("Error fetching player profile:", err);
    }
  }, [supabase]);

  // Seamlessly auto-provision/restore a student session without showing any login screen
  const autoSignInStudent = useCallback(async (forcedName?: string) => {
    try {
      let candidateName = forcedName || "Student";
      if (!forcedName) {
        try {
          const stored = localStorage.getItem("ph_saved_username");
          if (stored && stored.trim().length >= 2) {
            candidateName = stored.trim();
          } else {
            candidateName = `Student_${Math.floor(100 + Math.random() * 900)}`;
            localStorage.setItem("ph_saved_username", candidateName);
          }
        } catch {
          candidateName = `Student_${Math.floor(100 + Math.random() * 900)}`;
        }
      }

      const res = await fetch("/api/auth/username", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: candidateName }),
      });

      const data = await res.json();

      if (data.success && data.credentials) {
        const { data: signData, error: signError } = await supabase.auth.signInWithPassword({
          email: data.credentials.email,
          password: data.credentials.password,
        });

        if (!signError && signData?.user) {
          setUser(signData.user);
          await fetchProfile(signData.user.id);
          try {
            localStorage.setItem("ph_saved_username", candidateName);
          } catch {}
          return true;
        }
      }
    } catch (err) {
      console.error("Auto student sign-in error:", err);
    }
    return false;
  }, [supabase, fetchProfile]);

  const refreshProfile = async () => {
    if (user?.id) {
      await fetchProfile(user.id);
    }
  };

  const updateUsername = async (newName: string): Promise<boolean> => {
    setLoading(true);
    const success = await autoSignInStudent(newName.trim());
    setLoading(false);
    return success;
  };

  const signOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    try {
      localStorage.removeItem("ph_saved_username");
    } catch {}
    // Automatically initialize a fresh clean student session
    await autoSignInStudent();
    setLoading(false);
  };

  useEffect(() => {
    let mounted = true;

    async function initializeAuth() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!mounted) return;

        if (session?.user) {
          setUser(session.user);
          await fetchProfile(session.user.id);
        } else {
          // No user session yet — automatically provision one in the background!
          await autoSignInStudent();
        }
      } catch (err) {
        console.error("Auth init error:", err);
        await autoSignInStudent();
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;

      if (event === "SIGNED_OUT" || !session) {
        // Automatically maintain active student session
        await autoSignInStudent();
      } else if (session?.user) {
        setUser(session.user);
        await fetchProfile(session.user.id);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, autoSignInStudent, fetchProfile]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        refreshProfile,
        updateUsername,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
