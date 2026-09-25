"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CyberInput } from "@/components/ui/CyberInput";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { CyberButton } from "@/components/ui/CyberButton";
import { TerminalPanel } from "@/components/ui/TerminalPanel";
import { ShieldCheck, AlertCircle, ArrowRight, UserCheck, Mail, Hash, User } from "lucide-react";

export function RegisterForm() {
  const router = useRouter();
  const supabase = createClient();

  const [fullName, setFullName] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [registrationState, setRegistrationState] = useState<{
    status: "idle" | "email_verification_required" | "success";
    message: string;
  }>({ status: "idle", message: "" });

  // Inline Validation
  const validateField = (field: string, value: string) => {
    const newErrors = { ...errors };

    switch (field) {
      case "fullName":
        if (!value.trim()) {
          newErrors.fullName = "Full name is required";
        } else if (value.trim().length > 60) {
          newErrors.fullName = "Name cannot exceed 60 characters";
        } else {
          delete newErrors.fullName;
        }
        break;

      case "rollNumber":
        const cleanRoll = value.trim().toUpperCase();
        if (!cleanRoll) {
          newErrors.rollNumber = "Roll number is required";
        } else if (!/^[A-Z0-9_-]{3,20}$/.test(cleanRoll)) {
          newErrors.rollNumber = "Must be 3-20 alphanumeric characters (e.g. 23CYS001)";
        } else {
          delete newErrors.rollNumber;
        }
        break;

      case "email":
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!value.trim()) {
          newErrors.email = "Institutional email is required";
        } else if (!emailRegex.test(value.trim())) {
          newErrors.email = "Please enter a valid email address";
        } else {
          delete newErrors.email;
        }
        break;

      case "password":
        if (!value) {
          newErrors.password = "Password is required";
        } else if (value.length < 6) {
          newErrors.password = "Password must be at least 6 characters";
        } else {
          delete newErrors.password;
        }

        // Also check confirmation if already typed
        if (confirmPassword && value !== confirmPassword) {
          newErrors.confirmPassword = "Passwords do not match";
        } else if (confirmPassword && value === confirmPassword) {
          delete newErrors.confirmPassword;
        }
        break;

      case "confirmPassword":
        if (!value) {
          newErrors.confirmPassword = "Confirm your password";
        } else if (value !== password) {
          newErrors.confirmPassword = "Passwords do not match";
        } else {
          delete newErrors.confirmPassword;
        }
        break;
    }

    setErrors(newErrors);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validate all fields
    const newErrors: { [key: string]: string } = {};
    const cleanName = fullName.trim();
    const cleanRoll = rollNumber.trim().toUpperCase();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) newErrors.fullName = "Full name is required";
    if (!cleanRoll) newErrors.rollNumber = "Roll number is required";
    if (!cleanEmail) newErrors.email = "Institutional email is required";
    if (!password) newErrors.password = "Password is required";
    if (password && password.length < 6)
      newErrors.password = "Password must be at least 6 characters";
    if (password !== confirmPassword)
      newErrors.confirmPassword = "Passwords do not match";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    if (supabaseUrl.includes("placeholder-project") || !supabaseUrl) {
      setFormError(
        "Supabase credentials not configured yet! Please update .env.local with your real NEXT_PUBLIC_SUPABASE_URL and Anon key."
      );
      setLoading(false);
      return;
    }

    try {
      // 1. Check if roll number is already registered in profiles
      const { data: existingRoll, error: checkError } = await supabase
        .from("profiles")
        .select("id")
        .eq("roll_number", cleanRoll)
        .maybeSingle();

      if (existingRoll) {
        setFormError(
          "This roll number is already registered. Try logging in or use your registered roll number."
        );
        setLoading(false);
        return;
      }

      // 2. Execute Supabase Auth signUp
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: cleanEmail,
        password: password,
        options: {
          data: {
            name: cleanName,
            roll_number: cleanRoll,
          },
        },
      });

      if (authError) {
        // Map raw errors to safe, friendly cybersecurity lab messages
        if (authError.message.toLowerCase().includes("user already registered")) {
          setFormError("An account with this email address already exists.");
        } else if (authError.message.toLowerCase().includes("password")) {
          setFormError("Password does not meet system security policies.");
        } else {
          setFormError("Unable to initialize operative account. Please verify credentials.");
        }
        setLoading(false);
        return;
      }

      // 3. Check session state (Email confirmation vs Direct session)
      if (authData.session) {
        // Direct authenticated session established
        setRegistrationState({
          status: "success",
          message: "OPERATIVE CREATED. Welcome to Packet Hunter.",
        });

        setTimeout(() => {
          router.push("/missions");
          router.refresh();
        }, 1200);
      } else {
        // Email verification required
        setRegistrationState({
          status: "email_verification_required",
          message:
            "REGISTRATION INITIALIZED. Check your email to verify your operative credentials.",
        });
      }
    } catch (err: any) {
      console.error("Registration error:", err);
      setFormError("A network error occurred while establishing connection to auth gateway.");
    } finally {
      setLoading(false);
    }
  };

  if (registrationState.status === "email_verification_required") {
    return (
      <TerminalPanel
        title="REGISTRATION INITIALIZED"
        subtitle="VERIFICATION REQUIRED"
        badge="SYS // PENDING"
        variant="cyan"
        className="max-w-md w-full mx-auto"
      >
        <div className="text-center py-6 space-y-4 font-mono">
          <div className="w-16 h-16 mx-auto rounded-full bg-cyan-950/60 border border-cyan-400 flex items-center justify-center shadow-cyan-glow">
            <Mail className="w-8 h-8 text-cyan-400 animate-pulse" />
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-bold text-white tracking-wider">
              VERIFICATION DISPATCHED
            </h3>
            <p className="text-sm text-cyan-300/90">
              {registrationState.message}
            </p>
            <p className="text-xs text-slate-500">
              Activation link sent to: <span className="text-slate-300 font-semibold">{email}</span>
            </p>
          </div>

          <div className="pt-4 border-t border-slate-800">
            <Link href="/login">
              <CyberButton variant="outline" size="md">
                RETURN TO LOGIN
              </CyberButton>
            </Link>
          </div>
        </div>
      </TerminalPanel>
    );
  }

  if (registrationState.status === "success") {
    return (
      <TerminalPanel
        title="ACCESS GRANTED"
        subtitle="IDENTITY RECOGNIZED"
        badge="SYS // VERIFIED"
        variant="green"
        className="max-w-md w-full mx-auto"
      >
        <div className="text-center py-6 space-y-4 font-mono">
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-950/60 border border-emerald-400 flex items-center justify-center shadow-green-glow">
            <UserCheck className="w-8 h-8 text-emerald-400" />
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-bold text-emerald-400 tracking-wider">
              OPERATIVE CREATED
            </h3>
            <p className="text-sm text-slate-300">
              Welcome to Packet Hunter. Initializing Mission Hub...
            </p>
          </div>
        </div>
      </TerminalPanel>
    );
  }

  return (
    <TerminalPanel
      title="INITIALIZE OPERATIVE"
      subtitle="ENCRYPTED AUTHENTICATION"
      badge="CLEARANCE // L1"
      className="max-w-lg w-full mx-auto"
    >
      <form onSubmit={handleRegister} className="space-y-4">
        {/* Subtitle */}
        <p className="text-xs text-slate-400 font-mono tracking-wide mb-2">
          Create your identity to enter the network investigation lab.
        </p>

        {formError && (
          <div className="p-3 rounded bg-rose-950/40 border border-rose-500/50 flex items-start gap-2.5 text-xs text-rose-300 font-mono">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold uppercase tracking-wider block">ACCESS DENIED</span>
              <span>{formError}</span>
            </div>
          </div>
        )}

        {/* FULL NAME */}
        <CyberInput
          label="FULL NAME"
          name="fullName"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            validateField("fullName", e.target.value);
          }}
          placeholder="Enter your name"
          leftIcon={<User className="w-4 h-4" />}
          error={errors.fullName}
          autoComplete="name"
          required
        />

        {/* ROLL NUMBER */}
        <CyberInput
          label="ROLL NUMBER"
          name="rollNumber"
          value={rollNumber}
          onChange={(e) => {
            const val = e.target.value.toUpperCase();
            setRollNumber(val);
            validateField("rollNumber", val);
          }}
          placeholder="Enter your roll number (e.g. 23CYS001)"
          leftIcon={<Hash className="w-4 h-4" />}
          error={errors.rollNumber}
          helperText="Unique institutional ID"
          autoComplete="off"
          required
        />

        {/* EMAIL */}
        <CyberInput
          label="EMAIL"
          name="email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            validateField("email", e.target.value);
          }}
          placeholder="Enter institutional email"
          leftIcon={<Mail className="w-4 h-4" />}
          error={errors.email}
          autoComplete="email"
          required
        />

        {/* PASSWORD */}
        <PasswordInput
          label="PASSWORD"
          name="password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            validateField("password", e.target.value);
          }}
          placeholder="•••••••••••"
          showStrengthMeter={true}
          error={errors.password}
        />

        {/* CONFIRM PASSWORD */}
        <PasswordInput
          label="CONFIRM PASSWORD"
          name="confirmPassword"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            validateField("confirmPassword", e.target.value);
          }}
          placeholder="•••••••••••"
          error={errors.confirmPassword}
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
            INITIALIZE OPERATIVE
          </CyberButton>
        </div>

        {/* BOTTOM REDIRECT */}
        <div className="pt-3 border-t border-slate-800/80 text-center font-mono text-xs text-slate-400">
          Already registered?{" "}
          <Link
            href="/login"
            className="text-cyan-400 hover:text-cyan-300 font-bold tracking-wider hover:underline ml-1"
          >
            LOGIN →
          </Link>
        </div>
      </form>
    </TerminalPanel>
  );
}
