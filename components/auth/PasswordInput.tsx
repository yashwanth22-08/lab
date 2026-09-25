"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Lock, Check, X } from "lucide-react";

interface PasswordInputProps {
  label?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  placeholder?: string;
  showStrengthMeter?: boolean;
  id?: string;
  name?: string;
}

export function PasswordInput({
  label = "PASSWORD",
  value,
  onChange,
  error,
  placeholder = "••••••••••••",
  showStrengthMeter = false,
  id,
  name = "password",
}: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);

  // Password strength calculation
  const calculateStrength = (pass: string) => {
    if (!pass) return { score: 0, label: "Empty", barCount: 0 };
    let score = 0;
    if (pass.length >= 6) score += 1;
    if (pass.length >= 8) score += 1;
    if (/[A-Z]/.test(pass)) score += 1;
    if (/[0-9]/.test(pass)) score += 1;
    if (/[^A-Za-z0-9]/.test(pass)) score += 1;

    if (score <= 2) {
      return { score: 1, label: "Weak", barCount: 4, color: "text-rose-400 bg-rose-500" };
    } else if (score <= 4) {
      return { score: 2, label: "Medium", barCount: 7, color: "text-amber-400 bg-amber-500" };
    } else {
      return { score: 3, label: "Strong", barCount: 10, color: "text-emerald-400 bg-emerald-500" };
    }
  };

  const strength = calculateStrength(value);

  // Render ASCII block bar according to Section 19
  const renderAsciiBlocks = (count: number) => {
    const total = 10;
    const filled = "█".repeat(count);
    const empty = "░".repeat(Math.max(0, total - count));
    return `${filled}${empty}`;
  };

  return (
    <div className="w-full flex flex-col gap-1.5 font-mono">
      <div className="flex items-center justify-between">
        <label
          htmlFor={id || name}
          className="text-xs uppercase tracking-wider text-cyan-400/90 font-semibold flex items-center gap-1.5"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
          {label}
        </label>

        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="text-[11px] text-slate-400 hover:text-cyan-300 transition-colors flex items-center gap-1 focus:outline-none"
        >
          {showPassword ? (
            <>
              <EyeOff className="w-3.5 h-3.5 text-cyan-400" />
              <span>Hide</span>
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5 text-cyan-400" />
              <span>Show</span>
            </>
          )}
        </button>
      </div>

      <div className="relative flex items-center">
        <div className="absolute left-3 text-cyan-500/70 pointer-events-none">
          <Lock className="w-4 h-4" />
        </div>

        <input
          suppressHydrationWarning
          id={id || name}
          name={name}
          type={showPassword ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`
            w-full bg-slate-950/80 text-slate-100 text-sm font-mono tracking-wide
            border ${error ? "border-rose-500/80 focus:border-rose-400 focus:shadow-red-glow" : "border-cyan-500/30 focus:border-cyan-400 focus:shadow-cyan-glow"}
            rounded-sm py-2.5 pl-10 pr-10 transition-all duration-200 outline-none
            placeholder:text-slate-600
          `}
        />
      </div>

      {showStrengthMeter && value.length > 0 && (
        <div className="mt-1 p-2 bg-slate-900/60 border border-slate-800 rounded text-xs space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">PASSWORD STRENGTH</span>
            <span className={`font-bold ${strength.color?.split(" ")[0]}`}>
              {strength.label}
            </span>
          </div>
          <div className="font-mono text-xs tracking-widest text-cyan-400 select-none">
            {renderAsciiBlocks(strength.barCount)}
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs text-rose-400 flex items-center gap-1 font-mono tracking-tight mt-0.5">
          <span className="text-rose-500">▶</span>
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
