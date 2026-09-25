"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { TerminalPanel } from "@/components/ui/TerminalPanel";
import { CyberButton } from "@/components/ui/CyberButton";
import { CyberInput } from "@/components/ui/CyberInput";
import type { LeaderboardEntry } from "@/types/database";
import {
  Trophy,
  Medal,
  Search,
  RefreshCw,
  Shield,
  ArrowRight,
  Flame,
  Radio,
} from "lucide-react";

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/leaderboard", { cache: "no-store" });
      const data = await res.json();
      if (data.leaderboard) {
        setEntries(data.leaderboard);
      }
    } catch (err) {
      console.error("Leaderboard load error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const filteredEntries = entries.filter((e) => {
    const q = search.toLowerCase();
    return (
      e.name.toLowerCase().includes(q) ||
      e.roll_number.toLowerCase().includes(q)
    );
  });

  const getRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <span className="inline-flex items-center gap-1 font-bold text-amber-300 bg-amber-950/60 border border-amber-500/50 px-2 py-0.5 rounded shadow-amber-500/20 shadow-sm">
          <span>🥇</span>
          <span>1ST</span>
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span className="inline-flex items-center gap-1 font-bold text-slate-300 bg-slate-800/80 border border-slate-500/50 px-2 py-0.5 rounded">
          <span>🥈</span>
          <span>2ND</span>
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span className="inline-flex items-center gap-1 font-bold text-amber-600 bg-amber-950/30 border border-amber-700/50 px-2 py-0.5 rounded">
          <span>🥉</span>
          <span>3RD</span>
        </span>
      );
    }
    return (
      <span className="text-slate-400 font-mono font-semibold px-2">
        #{rank}
      </span>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 font-mono space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs text-purple-400 font-semibold mb-1">
            <Trophy className="w-4 h-4 text-purple-400" />
            <span>GLOBAL ACADEMIC STANDINGS // LIVE TELEMETRY</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white uppercase tracking-wider">
            PACKET HUNTER LEADERBOARD
          </h1>
          <p className="text-xs text-slate-400 font-sans mt-0.5">
            Real-time operative rankings calculated server-side based on verified challenge XP.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <CyberButton
            onClick={fetchLeaderboard}
            variant="outline"
            size="sm"
            loading={loading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            REFRESH
          </CyberButton>
          <Link href="/missions">
            <CyberButton
              variant="cyan"
              size="sm"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              ENTER LAB
            </CyberButton>
          </Link>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="w-full sm:max-w-md">
          <CyberInput
            placeholder="Search by Operative Name or Roll Number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>

        <div className="text-xs text-slate-400 self-end sm:self-center">
          TOTAL ACTIVE OPERATIVES:{" "}
          <span className="text-cyan-400 font-bold">{entries.length}</span>
        </div>
      </div>

      {/* Leaderboard Table Panel */}
      <TerminalPanel
        title="OPERATIVE TELEMETRY MATRIX"
        subtitle="SORTED BY TOTAL XP DESC"
        badge="CLASSIFIED ARCHIVES"
        variant="purple"
      >
        {loading && entries.length === 0 ? (
          <div className="py-16 text-center text-xs text-cyan-400">
            <div className="inline-block w-8 h-8 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin mb-3" />
            <p>COMPUTING GLOBAL STANDINGS FROM SUPABASE DATABASE...</p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-500">
            <Shield className="w-12 h-12 mx-auto mb-3 text-slate-700" />
            <p className="text-sm font-bold text-slate-400">
              NO OPERATIVES FOUND
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Be the first student to initialize an operative profile and solve Mission 01!
            </p>
            <div className="mt-4">
              <Link href="/register">
                <CyberButton variant="cyan" size="sm">
                  INITIALIZE OPERATIVE →
                </CyberButton>
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">RANK</th>
                  <th className="py-3 px-4">OPERATIVE NAME</th>
                  <th className="py-3 px-4">ROLL NUMBER</th>
                  <th className="py-3 px-4 text-center">MISSIONS</th>
                  <th className="py-3 px-4 text-right">TOTAL XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredEntries.map((player) => (
                  <tr
                    key={player.player_id}
                    className="hover:bg-slate-900/40 transition-colors group"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      {getRankBadge(player.rank)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-bold text-slate-100 uppercase group-hover:text-cyan-300 transition-colors">
                        {player.name}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-cyan-400/90">
                      {player.roll_number}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-center">
                      <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300">
                        {player.missions_completed} / 5
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-right font-bold text-cyan-400 text-sm">
                      {player.total_xp} XP
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </TerminalPanel>
    </div>
  );
}
