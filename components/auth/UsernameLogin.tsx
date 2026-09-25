"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { TerminalPanel } from "@/components/ui/TerminalPanel";
import { CyberButton } from "@/components/ui/CyberButton";
import {
  User,
  Sparkles,
  ArrowRight,
  AlertCircle,
  GraduationCap,
  Shield,
  RotateCcw,
} from "lucide-react";

export function UsernameLogin() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams?.get("redirectTo") || "/missions";

  const supabase = createClient();

  const [username, setUsername] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [showOptionalRoll, setShowOptionalRoll] = useState(false);
  const [savedUser, setSavedUser] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check if a username was saved in localStorage from a previous session
  useEffect(() => {
    try {
      const stored = localStorage.getItem("ph_saved_username");
      if (stored) {
        setSavedUser(stored);
        setUsername(stored);
      }
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  const handleStart = async (nameToUse?: string) => {
    const finalName = (nameToUse || username).trim();

    if (!finalName || finalName.length < 2) {
      setError("Please enter a username or student name (at least 2 letters).");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1. Call server API to prepare/auto-confirm synthetic student account
      const res = await fetch("/api/auth/username", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: finalName,
          roll_number: rollNumber.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.message || "Could not log in with this username. Please try again.");
        setLoading(false);
        return;
      }

      // 2. Sign in seamlessly via Supabase client to establish session cookies
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: data.credentials.email,
        password: data.credentials.password,
      });

      if (signInError) {
        console.error("Sign-in session error:", signInError);
        setError("Error establishing student session. Please try again.");
        setLoading(false);
        return;
      }

      // 3. Persist username locally for quick return
      try {
        localStorage.setItem("ph_saved_username", finalName);
      } catch {
        // Ignore
      }

      // 4. Smoothly navigate to the mission or requested page
      router.push(redirectTo);
      router.refresh();
    } catch (err: any) {
      console.error("Login error:", err);
      setError("Network error while connecting. Please check your connection.");
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleStart();
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-5 font-sans">
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 rounded-2xl bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 shadow-lg shadow-cyan-500/10 mb-1">
          <GraduationCap className="w-8 h-8" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-wide">
          Welcome to Packet Hunter! 👋
        </h1>
        <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-sm mx-auto">
          Enter your name below to start the cybersecurity Wireshark lab.
          <span className="block text-cyan-400 font-semibold mt-1">
            ✨ No password or email verification needed!
          </span>
        </p>
      </div>

      <div className="p-6 rounded-2xl bg-slate-900/80 border border-cyan-500/30 shadow-2xl backdrop-blur-md space-y-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Quick Resume Button if returning user */}
          {savedUser && (
            <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-500/30 flex items-center justify-between gap-3 text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="text-slate-200">
                  Resume as <strong className="text-cyan-300">{savedUser}</strong>?
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleStart(savedUser)}
                disabled={loading}
                className="px-3 py-1 rounded-lg bg-cyan-500 text-slate-950 font-bold text-xs hover:bg-cyan-400 transition-colors shadow-sm"
              >
                Resume →
              </button>
            </div>
          )}

          {/* Username Input */}
          <div className="space-y-1.5">
            <label className="text-xs sm:text-sm font-bold uppercase tracking-wider text-cyan-300 block font-mono">
              Student Name / Username:
            </label>
            <div className="relative flex items-center">
              <User className="w-5 h-5 text-slate-500 absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. Rahul, Alex, or Student_01"
                required
                autoFocus
                disabled={loading}
                className="w-full bg-slate-950 text-white text-base sm:text-lg font-medium pl-11 pr-4 py-3 rounded-xl border border-cyan-500/40 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 placeholder:text-slate-500 placeholder:font-normal transition-all"
              />
            </div>
            <p className="text-xs text-slate-400 pl-1">
              Pick any name or handle you like. It will be shown on your scorecard and leaderboard!
            </p>
          </div>

          {/* Optional Roll Number / Student ID Toggle */}
          <div>
            {!showOptionalRoll ? (
              <button
                type="button"
                onClick={() => setShowOptionalRoll(true)}
                className="text-xs text-cyan-400 hover:text-cyan-300 underline font-mono"
              >
                + Add optional College Roll # / Student ID
              </button>
            ) : (
              <div className="space-y-1.5 pt-1 animate-fadeIn">
                <label className="text-xs font-semibold text-slate-300 block font-mono">
                  ROLL NUMBER / STUDENT ID (OPTIONAL):
                </label>
                <input
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="e.g. CS2026-045"
                  disabled={loading}
                  className="w-full bg-slate-950 text-white text-sm font-mono px-3.5 py-2.5 rounded-lg border border-slate-700 focus:border-cyan-500 focus:outline-none transition-all placeholder:text-slate-600"
                />
              </div>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/50 text-xs sm:text-sm text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Big Start Button */}
          <CyberButton
            type="submit"
            variant="cyan"
            size="lg"
            className="w-full py-3.5 text-base font-bold shadow-xl shadow-cyan-500/20"
            loading={loading}
            rightIcon={<ArrowRight className="w-5 h-5" />}
          >
            {loading ? "PREPARING LAB..." : "🚀 ENTER LAB & START"}
          </CyberButton>
        </form>

        <div className="pt-2 text-center text-xs text-slate-400 border-t border-slate-800/80 font-sans">
          <span>Are you a teacher or instructor? </span>
          <button
            type="button"
            onClick={() => router.push("/admin")}
            className="text-cyan-400 font-semibold hover:underline font-mono"
          >
            Open Instructor Panel →
          </button>
        </div>
      </div>
    </div>
  );
}
