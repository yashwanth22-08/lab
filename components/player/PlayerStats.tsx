"use client";

import React from "react";
import { Profile, calculatePlayerLevel } from "@/types/database";
import { XPBar } from "./XPBar";
import { Shield, Award, Crosshair, Terminal } from "lucide-react";

interface PlayerStatsProps {
  profile: Profile;
  missionsCompleted?: number;
  totalMissions?: number;
  className?: string;
}

export function PlayerStats({
  profile,
  missionsCompleted = 0,
  totalMissions = 5,
  className = "",
}: PlayerStatsProps) {
  const levelInfo = calculatePlayerLevel(profile.total_xp);

  // Render ASCII Blocks for XP progress
  const totalBlocks = 16;
  const filled = Math.min(
    totalBlocks,
    Math.round((levelInfo.progressPercent / 100) * totalBlocks)
  );
  const empty = Math.max(0, totalBlocks - filled);
  const asciiXp = "█".repeat(filled) + "░".repeat(empty);

  return (
    <div
      className={`
        relative rounded-md bg-slate-950/85 backdrop-blur-md
        border border-cyan-500/40 p-5 font-mono shadow-2xl text-slate-200
        ${className}
      `}
    >
      {/* Corner crosshairs */}
      <span className="absolute -top-1 -left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-cyan-400" />
      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-cyan-400" />
      <span className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-cyan-400" />
      <span className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-cyan-400" />

      {/* Header identity */}
      <div className="border-b border-slate-800 pb-3 mb-4 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-cyan-400" />
            <h3 className="text-lg font-bold tracking-wider text-white uppercase">
              {profile.name}
            </h3>
          </div>
          <p className="text-xs text-cyan-400/80 font-mono tracking-widest mt-0.5">
            ROLL: {profile.roll_number}
          </p>
        </div>

        <span className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded border border-emerald-500/40 text-emerald-400 bg-emerald-950/30">
          OPERATIVE ACTIVE
        </span>
      </div>

      {/* Level & Rank */}
      <div className="space-y-4">
        <div>
          <span className="text-[11px] text-slate-500 uppercase tracking-widest block mb-0.5">
            LEVEL {String(levelInfo.level).padStart(2, "0")}
          </span>
          <span className="text-sm font-bold text-cyan-300 tracking-wide uppercase">
            {levelInfo.title}
          </span>
        </div>

        {/* XP Section */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-[11px] text-slate-500 uppercase tracking-widest">
              XP PROGRESSION
            </span>
            <span className="text-cyan-400 font-semibold">
              {profile.total_xp} XP
            </span>
          </div>

          <div className="text-xs text-cyan-400 select-none tracking-wider mb-2 font-mono">
            {asciiXp} <span className="text-slate-400 text-[11px] ml-2">{profile.total_xp} / {levelInfo.nextLevelXp}</span>
          </div>

          <XPBar totalXp={profile.total_xp} showDetails={false} />
        </div>

        {/* Missions Section */}
        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crosshair className="w-4 h-4 text-purple-400" />
            <span className="text-xs text-slate-400 uppercase tracking-wider">
              MISSIONS
            </span>
          </div>
          <span className="text-sm font-bold text-purple-300 tracking-widest">
            {missionsCompleted} / {totalMissions}
          </span>
        </div>
      </div>
    </div>
  );
}
