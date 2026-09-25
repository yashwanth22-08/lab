"use client";

import React from "react";
import { Terminal, Shield } from "lucide-react";

interface TerminalPanelProps {
  title?: string;
  subtitle?: string;
  badge?: string;
  children: React.ReactNode;
  className?: string;
  variant?: "cyan" | "green" | "red" | "purple";
  headerRight?: React.ReactNode;
}

export function TerminalPanel({
  title,
  subtitle,
  badge = "NODE // 01",
  children,
  className = "",
  variant = "cyan",
  headerRight,
}: TerminalPanelProps) {
  const borderVariants = {
    cyan: "border-cyan-500/30 hover:border-cyan-500/50 shadow-cyan-glow/20",
    green: "border-emerald-500/30 hover:border-emerald-500/50 shadow-green-glow/20",
    red: "border-rose-500/30 hover:border-rose-500/50 shadow-red-glow/20",
    purple: "border-purple-500/30 hover:border-purple-500/50 shadow-purple-glow/20",
  };

  const headerAccent = {
    cyan: "text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
    green: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
    red: "text-rose-400 bg-rose-500/10 border-rose-500/30",
    purple: "text-purple-400 bg-purple-500/10 border-purple-500/30",
  };

  return (
    <div
      className={`
        relative rounded-md bg-slate-950/80 backdrop-blur-md
        border ${borderVariants[variant]}
        shadow-2xl transition-all duration-300
        ${className}
      `}
    >
      {/* Tactical Corner Crosshairs */}
      <span className="absolute -top-1 -left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-cyan-400" />
      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-cyan-400" />
      <span className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-cyan-400" />
      <span className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-cyan-400" />

      {/* Terminal Title Bar */}
      {(title || subtitle || badge) && (
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800/80 bg-slate-900/60 rounded-t-md">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 mr-2">
              <span className="w-2 h-2 rounded-full bg-rose-500/80" />
              <span className="w-2 h-2 rounded-full bg-amber-500/80" />
              <span className="w-2 h-2 rounded-full bg-emerald-500/80" />
            </div>

            <Terminal className="w-3.5 h-3.5 text-cyan-400" />

            <div>
              {title && (
                <span className="text-xs font-mono font-bold tracking-wider text-slate-200 uppercase">
                  {title}
                </span>
              )}
              {subtitle && (
                <span className="text-[10px] font-mono text-slate-500 ml-2 hidden sm:inline">
                  // {subtitle}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {headerRight}
            {badge && (
              <span
                className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border uppercase tracking-widest ${headerAccent[variant]}`}
              >
                {badge}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Content Area */}
      <div className="p-4 sm:p-6">{children}</div>
    </div>
  );
}
