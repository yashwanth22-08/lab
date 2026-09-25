"use client";

import React, { forwardRef } from "react";

export interface CyberInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export const CyberInput = forwardRef<HTMLInputElement, CyberInputProps>(
  ({ label, error, helperText, leftIcon, rightElement, className = "", id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className="w-full flex flex-col gap-1.5 font-mono">
        {label && (
          <div className="flex items-center justify-between">
            <label
              htmlFor={inputId}
              className="text-xs uppercase tracking-wider text-cyan-400/90 font-semibold flex items-center gap-1.5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              {label}
            </label>
            {helperText && !error && (
              <span className="text-[10px] text-slate-500 tracking-normal font-sans">
                {helperText}
              </span>
            )}
          </div>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-3 text-cyan-500/70 pointer-events-none flex items-center justify-center">
              {leftIcon}
            </div>
          )}

          <input
            suppressHydrationWarning
            id={inputId}
            ref={ref}
            className={`
              w-full bg-slate-950/80 text-slate-100 text-sm font-mono tracking-wide
              border ${error ? "border-rose-500/80 focus:border-rose-400 focus:shadow-red-glow" : "border-cyan-500/30 focus:border-cyan-400 focus:shadow-cyan-glow"}
              rounded-sm py-2.5 transition-all duration-200 outline-none
              placeholder:text-slate-600 placeholder:font-mono
              ${leftIcon ? "pl-10" : "pl-3.5"}
              ${rightElement ? "pr-12" : "pr-3.5"}
              ${className}
            `}
            {...props}
          />

          {rightElement && (
            <div className="absolute right-2.5 flex items-center">
              {rightElement}
            </div>
          )}
        </div>

        {error && (
          <p className="text-xs text-rose-400 flex items-center gap-1 font-mono tracking-tight mt-0.5">
            <span className="text-rose-500">▶</span>
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  }
);

CyberInput.displayName = "CyberInput";
