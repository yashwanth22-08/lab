"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import type { Profile } from "@/types/database";
import { CyberButton } from "@/components/ui/CyberButton";
import {
  Shield,
  LogOut,
  Trophy,
  Radar,
  User as UserIcon,
  Menu,
  X,
  Radio,
} from "lucide-react";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function checkUser() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!mounted) return;

        if (session?.user) {
          setUser(session.user);
          const { data } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", session.user.id)
            .single();

          if (mounted && data) {
            setProfile(data as Profile);
          }
        } else {
          setUser(null);
          setProfile(null);
        }
      } catch (err) {
        console.error("Navbar auth sync error:", err);
      }
    }

    checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (session?.user) {
        setUser(session.user);
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .single();
        if (mounted && data) setProfile(data as Profile);
      } else {
        setUser(null);
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, pathname]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await supabase.auth.signOut();
      setUser(null);
      setProfile(null);
      router.push("/login");
      router.refresh();
    } catch (err) {
      console.error("Signout error:", err);
    } finally {
      setSigningOut(false);
      setMobileMenuOpen(false);
    }
  };

  const navLinks = [
    { href: "/missions", label: "MISSIONS", icon: <Radar className="w-4 h-4" /> },
    { href: "/leaderboard", label: "LEADERBOARD", icon: <Trophy className="w-4 h-4" /> },
    { href: "/profile", label: "PROFILE", icon: <UserIcon className="w-4 h-4" /> },
    { href: "/admin", label: "TEACHER LAB", icon: <Shield className="w-4 h-4 text-emerald-400" /> },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-cyan-500/20 bg-slate-950/85 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between font-mono">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded border border-cyan-500/60 bg-cyan-950/40 flex items-center justify-center text-cyan-400 group-hover:shadow-cyan-glow transition-all">
            <Radio className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-cyan-400 font-bold tracking-widest text-sm sm:text-base cyber-glow">
                ◈ PACKET HUNTER
              </span>
            </div>
            <span className="text-[9px] text-slate-500 tracking-widest uppercase block -mt-1">
              CYBER TRAINING LAB
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1.5 lg:gap-2.5">
          {navLinks.map((link) => {
            const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`
                  flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider
                  transition-all duration-200
                  ${
                    isActive
                      ? "text-cyan-300 bg-cyan-950/70 border border-cyan-500/50 shadow-cyan-glow/20"
                      : "text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent"
                  }
                `}
              >
                {link.icon}
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right CTA / User Status */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3.5">
              {profile && (
                <div className="text-right">
                  <div className="text-sm font-bold text-white tracking-wide">
                    {profile.name}
                  </div>
                  <div className="text-xs text-cyan-400 font-mono">
                    {profile.roll_number} • <strong className="text-amber-300">{profile.total_xp} XP</strong>
                  </div>
                </div>
              )}

              <CyberButton
                onClick={handleLogout}
                variant="outline"
                size="sm"
                loading={signingOut}
                leftIcon={<LogOut className="w-3.5 h-3.5" />}
              >
                LOGOUT
              </CyberButton>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <CyberButton variant="outline" size="sm">
                  LOGIN
                </CyberButton>
              </Link>
              <Link href="/register">
                <CyberButton variant="cyan" size="sm">
                  REGISTER
                </CyberButton>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex md:hidden">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded text-slate-400 hover:text-cyan-400 hover:bg-slate-900 border border-slate-800"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-cyan-500/30 bg-slate-950/95 px-4 pt-3 pb-5 space-y-3 font-mono">
          <div className="space-y-1">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`
                    flex items-center gap-2.5 px-3 py-2 rounded text-xs font-semibold uppercase tracking-wider
                    ${
                      isActive
                        ? "text-cyan-400 bg-cyan-950/60 border border-cyan-500/30"
                        : "text-slate-300 hover:text-cyan-300 hover:bg-slate-900"
                    }
                  `}
                >
                  {link.icon}
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-800">
            {user ? (
              <div className="space-y-3">
                {profile && (
                  <div className="px-2">
                    <p className="text-xs font-bold text-white uppercase">{profile.name}</p>
                    <p className="text-[10px] text-cyan-400">{profile.roll_number} • {profile.total_xp} XP</p>
                  </div>
                )}
                <CyberButton
                  onClick={handleLogout}
                  variant="outline"
                  size="sm"
                  className="w-full"
                  loading={signingOut}
                  leftIcon={<LogOut className="w-4 h-4" />}
                >
                  LOGOUT
                </CyberButton>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                  <CyberButton variant="outline" size="sm" className="w-full">
                    LOGIN
                  </CyberButton>
                </Link>
                <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                  <CyberButton variant="cyan" size="sm" className="w-full">
                    REGISTER
                  </CyberButton>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
