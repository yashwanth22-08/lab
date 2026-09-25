"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CyberInput } from "@/components/ui/CyberInput";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { CyberButton } from "@/components/ui/CyberButton";
import { TerminalPanel } from "@/components/ui/TerminalPanel";
import { Mail, ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") || "/missions";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState(false);

  const supabase = createClient();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg("Please provide both email and password.");
      return;
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    if (supabaseUrl.includes("placeholder-project") || !supabaseUrl) {
      setErrorMsg(
        "Supabase credentials not configured yet! Please update .env.local with your real NEXT_PUBLIC_SUPABASE_URL and Anon key."
      );
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: password,
      });

      if (error) {
        // Safe, non-enumerating error message as mandated in Section 6 & 16
        setErrorMsg("Authentication failed. Please verify your credentials.");
        setLoading(false);
        return;
      }

      if (data.session) {
        setAuthSuccess(true);
        setTimeout(() => {
          router.push(redirectTo);
          router.refresh();
        }, 800);
      }
    } catch (err: any) {
      console.error("Login exception:", err);
      setErrorMsg("Authentication gateway timeout. Please retry.");
      setLoading(false);
    }
  };

  if (authSuccess) {
    return (
      <TerminalPanel
        title="ACCESS GRANTED"
        subtitle="CLEARANCE VERIFIED"
        badge="SYS // AUTHORIZED"
        variant="green"
        className="max-w-md w-full mx-auto"
      >
        <div className="text-center py-6 space-y-4 font-mono">
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-950/60 border border-emerald-400 flex items-center justify-center shadow-green-glow">
            <CheckCircle2 className="w-8 h-8 text-emerald-400" />
          </div>

          <div className="space-y-1">
            <h3 className="text-lg font-bold text-emerald-400 tracking-wider">
              ACCESS GRANTED
            </h3>
            <p className="text-sm text-slate-300">
              Welcome, Operative. Redirecting to Lab...
            </p>
          </div>
        </div>
      </TerminalPanel>
    );
  }

  return (
    <TerminalPanel
      title="OPERATIVE LOGIN"
      subtitle="SECURE GATEWAY"
      badge="CLEARANCE // L0"
      className="max-w-md w-full mx-auto"
    >
      <form onSubmit={handleLogin} className="space-y-4 font-mono">
        <p className="text-xs text-slate-400 tracking-wide mb-2">
          Authenticate to continue your investigation.
        </p>

        {errorMsg && (
          <div className="p-3 rounded bg-rose-950/40 border border-rose-500/50 flex items-start gap-2.5 text-xs text-rose-300">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold uppercase tracking-wider block">ACCESS DENIED</span>
              <span>{errorMsg}</span>
            </div>
          </div>
        )}

        {/* EMAIL */}
        <CyberInput
          label="EMAIL"
          type="email"
          name="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          leftIcon={<Mail className="w-4 h-4" />}
          autoComplete="email"
          required
        />

        {/* PASSWORD */}
        <PasswordInput
          label="PASSWORD"
          name="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="•••••••••••"
        />

        {/* SUBMIT BUTTON */}
        <div className="pt-2">
          <CyberButton
            type="submit"
            variant="cyan"
            size="lg"
            loading={loading}
            className="w-full"
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            ACCESS LAB
          </CyberButton>
        </div>

        {/* BOTTOM REDIRECT */}
        <div className="pt-3 border-t border-slate-800/80 text-center text-xs text-slate-400">
          New operative?{" "}
          <Link
            href="/register"
            className="text-cyan-400 hover:text-cyan-300 font-bold tracking-wider hover:underline ml-1"
          >
            REGISTER →
          </Link>
        </div>
      </form>
    </TerminalPanel>
  );
}
