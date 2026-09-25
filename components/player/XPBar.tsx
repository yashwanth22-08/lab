"use client";

import React from "react";
import { calculatePlayerLevel } from "@/types/database";

interface XPBarProps {
  totalXp: number;
  showDetails?: boolean;
  className?: string;
}

export function XPBar({ totalXp, showDetails = true, className = "" }: XPBarProps) {
  const levelInfo = calculatePlayerLevel(totalXp);

  // Render ASCII Blocks
  const totalBlocks = 20;
  const filledBlocks = Math.min(
    totalBlocks,
    Math.round((levelInfo.progressPercent / 100) * totalBlocks)
  );
  const emptyBlocks = Math.max(0, totalBlocks - filledBlocks);
  const asciiBar = "█".repeat(filledBlocks) + "░".repeat(emptyBlocks);

  return (
    <div className={`font-mono ${className}`}>
      {showDetails && (
        <div className="flex items-center justify-between text-xs mb-1.5">
          <div className="flex items-center gap-2">
            <span className="text-cyan-400 font-bold uppercase tracking-wider">
              LVL {String(levelInfo.level).padStart(2, "0")}
            </span>
            <span className="text-slate-400 uppercase tracking-wide">
              {levelInfo.title}
            </span>
          </div>
          <span className="text-cyan-300 font-semibold tracking-wider">
            {totalXp} XP
          </span>
        </div>
      )}

      {/* Cyber animated progress bar */}
      <div className="relative w-full h-3 bg-slate-950 border border-cyan-500/40 rounded-sm overflow-hidden p-0.5">
        <div
          className="h-full bg-gradient-to-r from-cyan-500 via-blue-500 to-emerald-400 transition-all duration-700 ease-out shadow-cyan-glow"
          style={{ width: `${levelInfo.progressPercent}%` }}
        />
        {/* Subtle scanning highlight */}
        <div className="absolute inset-0 bg-white/10 opacity-20 pointer-events-none" />
      </div>

      {showDetails && (
        <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
          <span className="text-cyan-500/80 tracking-widest hidden sm:inline select-none">
            {asciiBar}
          </span>
          <span className="ml-auto">
            {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP to next rank
          </span>
        </div>
      )}
    </div>
  );
}
