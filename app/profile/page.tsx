"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AuthGuard, useAuth } from "@/components/auth/AuthGuard";
import { createClient } from "@/lib/supabase/client";
import { PlayerStats } from "@/components/player/PlayerStats";
import { XPBar } from "@/components/player/XPBar";
import { TerminalPanel } from "@/components/ui/TerminalPanel";
import { CyberButton } from "@/components/ui/CyberButton";
import type { MissionProgress, PlayerBadge } from "@/types/database";
import {
  Shield,
  Award,
  CheckCircle2,
  Clock,
  ArrowRight,
  Radar,
  Lock,
  Calendar,
} from "lucide-react";

function ProfileContent() {
  const { user, profile } = useAuth();
  const supabase = createClient();

  const [progressList, setProgressList] = useState<MissionProgress[]>([]);
  const [badges, setBadges] = useState<PlayerBadge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProfileData() {
      if (!user) return;
      try {
        const { data: progress } = await supabase
          .from("mission_progress")
          .select("*")
          .eq("player_id", user.id);

        if (progress) {
          setProgressList(progress);
        }

        const { data: dbBadges } = await supabase
          .from("player_badges")
          .select("*, badge:badges(*)")
          .eq("player_id", user.id);

        if (dbBadges) {
          setBadges(dbBadges);
        }
      } catch (err) {
        console.error("Error loading profile data:", err);
      } finally {
        setLoading(false);
      }
    }

    loadProfileData();
  }, [user, supabase]);

  const completedCount = progressList.filter(
    (p) => p.status === "COMPLETED"
  ).length;

  const missionNames: { [id: number]: string } = {
    1: "Packet Radar — Interface & Identification",
    2: "Protocol Hunt — Display Filters",
    3: "DNS Detective — Domain Resolution",
    4: "TCP Tracker — Handshake Analysis",
    5: "Suspicious Packet — Threat Hunting",
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 font-mono space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs text-cyan-400 font-semibold mb-1">
            <Shield className="w-4 h-4 text-cyan-400" />
            <span>OPERATIVE DOSSIER // LEVEL 1 RECON</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white uppercase tracking-wider">
            PLAYER PROFILE
          </h1>
          <p className="text-xs text-slate-400 font-sans mt-0.5">
            Verified student identity, tactical XP telemetry, and operational accomplishments.
          </p>
        </div>

        <Link href="/missions">
          <CyberButton
            variant="cyan"
            size="sm"
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            OPEN MISSION HUB
          </CyberButton>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Player Card */}
        <div>
          {profile ? (
            <PlayerStats
              profile={profile}
              missionsCompleted={completedCount}
              totalMissions={5}
            />
          ) : (
            <div className="p-6 rounded bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
              Loading operative profile...
            </div>
          )}

          <div className="mt-6 p-4 rounded-md bg-slate-950/60 border border-slate-800 text-xs space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                <span>OPERATIVE SINCE</span>
              </span>
              <span className="text-slate-200">
                {profile?.created_at
                  ? new Date(profile.created_at).toLocaleDateString()
                  : "RECENT"}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>SYSTEM CLEARANCE</span>
              <span className="text-emerald-400 font-bold">VERIFIED</span>
            </div>
          </div>
        </div>

        {/* Right Column: Mission History & Badges */}
        <div className="lg:col-span-2 space-y-6">
          {/* Mission Progress List */}
          <TerminalPanel
            title="MISSION HISTORY"
            badge={`${completedCount} / 5 COMPLETE`}
            variant="cyan"
          >
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((mId) => {
                const prog = progressList.find((p) => p.mission_id === mId);
                const isCompleted = prog?.status === "COMPLETED";
                const isUnlocked =
                  isCompleted ||
                  mId === 1 ||
                  (profile?.current_mission || 1) >= mId;

                return (
                  <div
                    key={mId}
                    className={`
                      p-3.5 rounded border transition-all flex items-center justify-between gap-4
                      ${
                        isCompleted
                          ? "bg-slate-900/60 border-emerald-500/40 text-slate-200"
                          : isUnlocked
                          ? "bg-slate-900/40 border-cyan-500/30 text-slate-300"
                          : "bg-slate-950/40 border-slate-800 text-slate-600 opacity-60"
                      }
                    `}
                  >
                    <div className="flex items-center gap-3">
                      {isCompleted ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                      ) : isUnlocked ? (
                        <Radar className="w-5 h-5 text-cyan-400 shrink-0" />
                      ) : (
                        <Lock className="w-5 h-5 text-slate-600 shrink-0" />
                      )}

                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider">
                          MISSION 0{mId}: {missionNames[mId]}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {isCompleted
                            ? `Completed • Score: +${prog?.score || 250} XP`
                            : isUnlocked
                            ? "Active / Available in Mission Hub"
                            : "Locked — Requires Previous Mission Completion"}
                        </div>
                      </div>
                    </div>

                    {isUnlocked && (
                      <Link href={`/missions/${mId}`}>
                        <CyberButton variant="ghost" size="sm">
                          {isCompleted ? "REVIEW" : "PLAY"}
                        </CyberButton>
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </TerminalPanel>

          {/* Badges Earned */}
          <TerminalPanel
            title="TACTICAL BADGES & ACHIEVEMENTS"
            badge={`${badges.length} UNLOCKED`}
            variant="purple"
          >
            {badges.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500">
                <Award className="w-10 h-10 mx-auto mb-2 text-slate-700" />
                <p>No tactical badges earned yet.</p>
                <p className="text-[11px] mt-1 text-slate-600">
                  Execute Mission 01 challenge to earn your First Blood badge!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {badges.map((b) => (
                  <div
                    key={b.badge_id}
                    className="p-3 rounded bg-slate-900/60 border border-purple-500/30 flex items-center gap-3"
                  >
                    <span className="text-2xl">{b.badge?.icon || "🎯"}</span>
                    <div>
                      <h4 className="text-xs font-bold text-white uppercase">
                        {b.badge?.name || b.badge_id}
                      </h4>
                      <p className="text-[10px] text-slate-400">
                        {b.badge?.description}
                      </p>
                      <p className="text-[10px] text-purple-400 font-semibold mt-0.5">
                        +{b.badge?.xp_bonus || 50} XP EARNED
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TerminalPanel>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <AuthGuard requireAuth={true}>
      <ProfileContent />
    </AuthGuard>
  );
}
