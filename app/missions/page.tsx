"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AuthGuard, useAuth } from "@/components/auth/AuthGuard";
import { createClient } from "@/lib/supabase/client";
import { PlayerStats } from "@/components/player/PlayerStats";
import { XPBar } from "@/components/player/XPBar";
import { CyberButton } from "@/components/ui/CyberButton";
import { TerminalPanel } from "@/components/ui/TerminalPanel";
import type { Mission, MissionProgress, PlayerBadge } from "@/types/database";
import {
  Radar,
  Lock,
  Unlock,
  CheckCircle2,
  Award,
  ArrowRight,
  Shield,
  FileDown,
  Terminal,
  Trophy,
} from "lucide-react";

// Fallback initial missions list matching architecture specification
const CANONICAL_MISSIONS: Partial<Mission>[] = [
  {
    id: 1,
    order_number: 1,
    title: "Packet Radar",
    subtitle: "Wireshark Interface & Packet Identification",
    difficulty: "BEGINNER",
    xp_reward: 250,
    pcap_file: "/pcaps/mission-01/packet-radar.pcapng",
    description: "Familiarize yourself with packet capture views, headers, source and destination IP addresses.",
  },
  {
    id: 2,
    order_number: 2,
    title: "Protocol Hunt",
    subtitle: "Protocols & Display Filters",
    difficulty: "BEGINNER",
    xp_reward: 250,
    pcap_file: "/pcaps/mission-02/protocol-hunt.pcapng",
    description: "Master Wireshark display filters to isolate specific network protocols across congested streams.",
  },
  {
    id: 3,
    order_number: 3,
    title: "DNS Detective",
    subtitle: "DNS Queries & Response Resolution",
    difficulty: "INTERMEDIATE",
    xp_reward: 300,
    pcap_file: "/pcaps/mission-03/dns-detective.pcapng",
    description: "Analyze DNS lookup queries, domain resolution records, and returned A-records for suspicious hosts.",
  },
  {
    id: 4,
    order_number: 4,
    title: "TCP Tracker",
    subtitle: "TCP Three-Way Handshake",
    difficulty: "INTERMEDIATE",
    xp_reward: 350,
    pcap_file: "/pcaps/mission-04/tcp-tracker.pcapng",
    description: "Trace transmission control protocol connection establishment: SYN -> SYN-ACK -> ACK.",
  },
  {
    id: 5,
    order_number: 5,
    title: "Suspicious Packet",
    subtitle: "Final Boss: Threat Hunting",
    difficulty: "ADVANCED",
    xp_reward: 500,
    pcap_file: "/pcaps/mission-05/suspicious-packet.pcapng",
    description: "Synthesize all skills to detect data exfiltration, isolate rogue IPs, and decrypt the operative flag.",
  },
];

function MissionHubContent() {
  const { user, profile, refreshProfile } = useAuth();
  const supabase = createClient();

  const [missions, setMissions] = useState<Mission[]>(CANONICAL_MISSIONS as Mission[]);
  const [progress, setProgress] = useState<{ [missionId: number]: MissionProgress }>({});
  const [badges, setBadges] = useState<PlayerBadge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!user) return;
      try {
        // 1. Fetch missions from DB
        const { data: dbMissions } = await supabase
          .from("missions")
          .select("*")
          .order("order_number", { ascending: true });

        if (dbMissions && dbMissions.length > 0) {
          setMissions(dbMissions);
        }

        // 2. Fetch student progress
        const { data: dbProgress } = await supabase
          .from("mission_progress")
          .select("*")
          .eq("player_id", user.id);

        if (dbProgress) {
          const map: { [id: number]: MissionProgress } = {};
          dbProgress.forEach((p) => {
            map[p.mission_id] = p;
          });
          setProgress(map);
        }

        // 3. Fetch player badges
        const { data: dbBadges } = await supabase
          .from("player_badges")
          .select("*, badge:badges(*)")
          .eq("player_id", user.id);

        if (dbBadges) {
          setBadges(dbBadges);
        }
      } catch (err) {
        console.error("Error loading mission hub data:", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [user, supabase]);

  const completedCount = Object.values(progress).filter(
    (p) => p.status === "COMPLETED"
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-mono">
      {/* Top Banner & Quick Telemetry */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs text-cyan-400 font-semibold mb-1">
            <Radar className="w-4 h-4 animate-spin text-cyan-400" />
            <span>SOC MISSION CONTROL // LAB TERMINAL</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white uppercase tracking-wider">
            MISSION HUB
          </h1>
          <p className="text-xs text-slate-400 font-sans mt-0.5">
            Select an unlocked operation below. Investigate PCAP captures and submit challenge flags.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/leaderboard">
            <CyberButton
              variant="outline"
              size="sm"
              leftIcon={<Trophy className="w-4 h-4 text-purple-400" />}
            >
              LEADERBOARD
            </CyberButton>
          </Link>
          <Link href="/profile">
            <CyberButton
              variant="cyan"
              size="sm"
              leftIcon={<Shield className="w-4 h-4" />}
            >
              OPERATIVE PROFILE
            </CyberButton>
          </Link>
        </div>
      </div>

      {/* Grid: Player Stats Sidebar + Mission Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Player Profile & Quick Stats */}
        <div className="space-y-6">
          {profile ? (
            <PlayerStats
              profile={profile}
              missionsCompleted={completedCount}
              totalMissions={missions.length}
            />
          ) : (
            <div className="p-5 rounded border border-slate-800 bg-slate-950/60 text-xs text-slate-400">
              Retrieving operative credentials...
            </div>
          )}

          {/* Badges Panel */}
          <TerminalPanel
            title="TACTICAL BADGES"
            badge={`${badges.length} EARNED`}
            variant="purple"
          >
            {badges.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-500">
                <Award className="w-8 h-8 mx-auto mb-2 text-slate-700" />
                <p>No badges unlocked yet.</p>
                <p className="text-[11px] mt-1 text-slate-600">
                  Complete Mission 01 to unlock First Blood.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {badges.map((b) => (
                  <div
                    key={b.badge_id}
                    className="p-2.5 rounded bg-slate-900/60 border border-purple-500/30 flex items-center gap-2.5"
                  >
                    <span className="text-xl">{b.badge?.icon || "🎖️"}</span>
                    <div>
                      <p className="text-xs font-bold text-white uppercase">
                        {b.badge?.name || b.badge_id}
                      </p>
                      <p className="text-[10px] text-purple-400">
                        +{b.badge?.xp_bonus || 50} XP
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TerminalPanel>
        </div>

        {/* Right: Missions List (5 Canonical Missions) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase tracking-wider pb-2 border-b border-slate-800/80">
            <span>OPERATIONAL BRIEFINGS</span>
            <span>
              STATUS: {completedCount} / {missions.length} CONQUERED
            </span>
          </div>

          <div className="space-y-4">
            {missions.map((mission, idx) => {
              const currentMissionLevel = profile?.current_mission || 1;
              const isFirst = mission.order_number === 1;
              const isPastCompleted = (progress[mission.id]?.status === "COMPLETED") || (currentMissionLevel > mission.order_number);
              const isUnlocked = isPastCompleted || isFirst || (currentMissionLevel === mission.order_number);

              const isCompleted = progress[mission.id]?.status === "COMPLETED";

              const difficultyColor = {
                BEGINNER: "text-emerald-400 border-emerald-500/30 bg-emerald-950/20",
                INTERMEDIATE: "text-cyan-400 border-cyan-500/30 bg-cyan-950/20",
                ADVANCED: "text-rose-400 border-rose-500/30 bg-rose-950/20",
              }[mission.difficulty || "BEGINNER"];

              return (
                <div
                  key={mission.id}
                  className={`
                    relative rounded-2xl border p-6 transition-all duration-300
                    ${
                      isCompleted
                        ? "bg-slate-950/85 border-emerald-500/40 hover:border-emerald-400 shadow-green-glow/10"
                        : isUnlocked
                        ? "bg-slate-950/90 border-cyan-500/40 hover:border-cyan-400 shadow-cyan-glow/20"
                        : "bg-slate-950/40 border-slate-800/60 opacity-60 pointer-events-none"
                    }
                  `}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-xs sm:text-sm text-cyan-400 font-bold uppercase tracking-wider font-mono">
                          MISSION 0{mission.order_number}
                        </span>
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider ${difficultyColor}`}
                        >
                          {mission.difficulty}
                        </span>

                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-bold bg-emerald-950/50 border border-emerald-500/40 px-2.5 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>COMPLETED</span>
                          </span>
                        ) : isUnlocked ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-cyan-300 font-bold bg-cyan-950/50 border border-cyan-500/40 px-2.5 py-0.5 rounded-full">
                            <Unlock className="w-3.5 h-3.5 text-cyan-400" />
                            <span>READY TO PLAY</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 font-bold bg-slate-900 border border-slate-800 px-2.5 py-0.5 rounded-full">
                            <Lock className="w-3.5 h-3.5 text-slate-500" />
                            <span>LOCKED</span>
                          </span>
                        )}
                      </div>

                      <h3 className="text-xl sm:text-2xl font-bold text-white tracking-wide">
                        {mission.title}
                      </h3>
                      <p className="text-sm text-cyan-300 font-medium">
                        {mission.subtitle}
                      </p>
                      <p className="text-sm text-slate-300 font-sans leading-relaxed line-clamp-2 pt-0.5">
                        {mission.description}
                      </p>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-800">
                      <span className="text-sm sm:text-base font-bold text-amber-300 font-mono tracking-wider">
                        +{mission.xp_reward} XP
                      </span>

                      {isUnlocked ? (
                        <Link href={`/missions/${mission.order_number}`}>
                          <CyberButton
                            variant={isCompleted ? "green" : "cyan"}
                            size="md"
                            className="px-4 py-2 font-bold text-sm shadow-md"
                            rightIcon={<ArrowRight className="w-4 h-4" />}
                          >
                            {isCompleted ? "REVIEW LAB" : "START EXERCISE"}
                          </CyberButton>
                        </Link>
                      ) : (
                        <span className="text-xs sm:text-sm text-slate-500 flex items-center gap-1 font-mono">
                          <Lock className="w-4 h-4" />
                          <span>LOCKED</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MissionHubPage() {
  return (
    <AuthGuard requireAuth={true}>
      <MissionHubContent />
    </AuthGuard>
  );
}
