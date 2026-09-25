"use client";

import React from "react";
import { Loader2 } from "lucide-react";

interface CyberButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "cyan" | "green" | "red" | "purple" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  glow?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export function CyberButton({
  children,
  variant = "cyan",
  size = "md",
  loading = false,
  glow = true,
  leftIcon,
  rightIcon,
  className = "",
  disabled,
  ...props
}: CyberButtonProps) {
  const sizeClasses = {
    sm: "px-3 py-1.5 text-xs tracking-wider",
    md: "px-5 py-2.5 text-sm tracking-widest",
    lg: "px-7 py-3.5 text-base tracking-widest",
  };

  const variantClasses = {
    cyan: "bg-cyan-500/10 text-cyan-400 border border-cyan-500/50 hover:bg-cyan-500/25 hover:border-cyan-400 hover:text-white hover:shadow-cyan-glow",
    green: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/50 hover:bg-emerald-500/25 hover:border-emerald-400 hover:text-white hover:shadow-green-glow",
    red: "bg-rose-500/10 text-rose-400 border border-rose-500/50 hover:bg-rose-500/25 hover:border-rose-400 hover:text-white hover:shadow-red-glow",
    purple: "bg-purple-500/10 text-purple-400 border border-purple-500/50 hover:bg-purple-500/25 hover:border-purple-400 hover:text-white hover:shadow-purple-glow",
    outline: "bg-transparent text-slate-300 border border-slate-700 hover:border-cyan-500/60 hover:text-cyan-400 hover:bg-cyan-950/20",
    ghost: "bg-transparent text-slate-400 hover:text-cyan-300 hover:bg-slate-800/40 border border-transparent",
  };

  return (
    <button
      suppressHydrationWarning
      disabled={disabled || loading}
      className={`
        relative inline-flex items-center justify-center font-mono font-semibold uppercase
        transition-all duration-200 select-none disabled:opacity-50 disabled:cursor-not-allowed
        rounded-sm group
        ${sizeClasses[size]}
        ${variantClasses[variant]}
        ${className}
      `}
      {...props}
    >
      {/* Corner crosshairs accents */}
      <span className="absolute -top-1 -left-1 w-1.5 h-1.5 border-t border-l border-cyan-400 opacity-60 group-hover:opacity-100 transition-opacity" />
      <span className="absolute -bottom-1 -right-1 w-1.5 h-1.5 border-b border-r border-cyan-400 opacity-60 group-hover:opacity-100 transition-opacity" />

      {loading ? (
        <span className="inline-flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-current" />
          <span>AUTHENTICATING...</span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-2">
          {leftIcon && <span className="shrink-0">{leftIcon}</span>}
          <span>{children}</span>
          {rightIcon && <span className="shrink-0 transition-transform group-hover:translate-x-1">{rightIcon}</span>}
        </span>
      )}
    </button>
  );
}
