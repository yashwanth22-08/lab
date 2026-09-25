"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AuthGuard, useAuth } from "@/components/auth/AuthGuard";
import { createClient } from "@/lib/supabase/client";
import { TerminalPanel } from "@/components/ui/TerminalPanel";
import { CyberButton } from "@/components/ui/CyberButton";
import { CyberInput } from "@/components/ui/CyberInput";
import { PacketAnalyzer } from "@/components/analyzer/PacketAnalyzer";
import type { Mission, MissionProgress } from "@/types/database";
import {
  Radar,
  ArrowLeft,
  FileDown,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Send,
  HelpCircle,
  Award,
  Terminal,
  Filter,
  Copy,
  Check,
  Target,
  BookOpen,
} from "lucide-react";

const CANONICAL_MISSIONS: { [id: number]: Partial<Mission> } = {
  1: {
    id: 1,
    order_number: 1,
    title: "Packet Radar",
    subtitle: "Wireshark Interface & Packet Identification",
    difficulty: "BEGINNER",
    xp_reward: 250,
    pcap_file: "/pcaps/mission-01/packet-radar.pcapng",
    briefing:
      "Welcome Operative. An unidentified workstation beaconed outward across internal subnets. Your task is to inspect the capture file in the Packet Analyzer, identify the transmission frame sent from 192.168.10.20, and determine its network protocol.",
    objective:
      "Find the packet sent from 192.168.10.20 in the Packet Analyzer. Identify the protocol name used.",
    wireshark_guide:
      "1. Examine the Packet Table in the right panel.\n2. Scroll down or apply a display filter: `ip.src == 192.168.10.20`.\n3. Click on the packet row to inspect its protocol layers in the Packet Details panel.\n4. Check the Protocol column or Internet Protocol layer.",
    suggested_filter: "ip.src == 192.168.10.20",
    challenge_question:
      "What protocol is being used for the packet sent from 192.168.10.20?",
    hints: [
      "Look at the Packet Table or apply the filter `ip.src == 192.168.10.20`.",
      "Check the Protocol column in the table or the Internet Control Message Protocol layer in Packet Details.",
    ],
  },
  2: {
    id: 2,
    order_number: 2,
    title: "Protocol Hunt",
    subtitle: "Display Filters & Traffic Segregation",
    difficulty: "BEGINNER",
    xp_reward: 250,
    pcap_file: "/pcaps/mission-02/protocol-hunt.pcapng",
    briefing:
      "SOC sensors triggered an alert on ICMP echo flood requests traversing internal subnets. Filter through the congested traffic capture to pinpoint the originating node IP address.",
    objective:
      "Apply an `icmp` filter in the Display Filter bar and identify the Source IP address sending the Echo (ping) requests.",
    wireshark_guide:
      "1. In the Display Filter bar on the right, type `icmp` and press Enter.\n2. Locate the frame with Info: `Echo (ping) request`.\n3. Extract the Source IP address from the packet list or IP layer.",
    suggested_filter: "icmp",
    challenge_question:
      "What is the Source IP address sending the ICMP Echo (ping) request?",
    hints: [
      "Type `icmp` into the filter bar to isolate ICMP frames from background TCP and DNS traffic.",
      "Inspect the Source column for the ping request frame (e.g. 192.168.1.45).",
    ],
  },
  3: {
    id: 3,
    order_number: 3,
    title: "DNS Detective",
    subtitle: "Query & Response Resolution",
    difficulty: "INTERMEDIATE",
    xp_reward: 300,
    pcap_file: "/pcaps/mission-03/dns-detective.pcapng",
    briefing:
      "An internal host resolved a suspicious domain name before initializing an outbound payload transfer. Discover the IP address returned by the authoritative DNS query.",
    objective:
      "Find the resolved IP address for the domain query `update-server.cyberlab.internal`.",
    wireshark_guide:
      "1. Filter the capture by `dns`.\n2. Locate the response packet to `update-server.cyberlab.internal`.\n3. Select the packet and expand the `Domain Name System` section in the Packet Details panel.\n4. Check the `Resolved Answer IP` field.",
    suggested_filter: "dns",
    challenge_question:
      "What IP address was returned in the DNS response for update-server.cyberlab.internal?",
    hints: [
      "Apply the filter `dns` and find the response packet.",
      "Expand 'Domain Name System' in Packet Details to see the resolved IP address (10.240.12.88).",
    ],
  },
  4: {
    id: 4,
    order_number: 4,
    title: "TCP Tracker",
    subtitle: "Three-Way Handshake Reconstruction",
    difficulty: "INTERMEDIATE",
    xp_reward: 350,
    pcap_file: "/pcaps/mission-04/tcp-tracker.pcapng",
    briefing:
      "Analyze the TCP three-way handshake sequence (SYN -> SYN-ACK -> ACK) established between client and server to verify target port configurations.",
    objective:
      "Identify the destination port targeted by the client in the initial SYN packet.",
    wireshark_guide:
      "1. Apply filter `tcp.flags.syn == 1 && tcp.flags.ack == 0` to isolate the initial handshake packet.\n2. Select the packet and examine the `Transmission Control Protocol` header in Packet Details.\n3. Find the `Destination Port` value.",
    suggested_filter: "tcp.flags.syn == 1 && tcp.flags.ack == 0",
    challenge_question:
      "What destination port was targeted in the initial TCP SYN packet?",
    hints: [
      "Apply filter: tcp.flags.syn == 1 && tcp.flags.ack == 0",
      "Look at the Destination Port inside the Transmission Control Protocol header (e.g. 443).",
    ],
  },
  5: {
    id: 5,
    order_number: 5,
    title: "Suspicious Packet",
    subtitle: "Final Boss: Threat Detection",
    difficulty: "ADVANCED",
    xp_reward: 500,
    pcap_file: "/pcaps/mission-05/suspicious-packet.pcapng",
    briefing:
      "EMERGENCY PROTOCOL ACTIVATED: High-volume exfiltration identified over an unconventional port. Trace the stream, inspect the TCP payload, and extract the secret flag string.",
    objective:
      "Inspect the suspicious high-port stream and find the secret flag formatted as: FLAG{...}",
    wireshark_guide:
      "1. Filter for `tcp.port == 8443`.\n2. Select the data-bearing packet (PSH/ACK).\n3. Inspect the `Raw Packet Bytes` panel at the bottom or the HTTP layer.\n4. Locate the string beginning with FLAG{.",
    suggested_filter: "tcp.port == 8443",
    challenge_question:
      "What is the secret flag retrieved from the suspicious stream payload?",
    hints: [
      "Filter for `tcp.port == 8443` to isolate the exfiltration stream.",
      "Look at the ASCII column in the Packet Bytes panel for the flag.",
      "The answer is formatted like FLAG{PACKET_MASTER_...}",
    ],
  },
};

function MissionDetailContent() {
  const params = useParams();
  const router = useRouter();
  const missionId = Number(params?.id) || 1;
  const { user, profile, refreshProfile } = useAuth();
  const supabase = createClient();

  const [mission, setMission] = useState<Mission | null>(
    (CANONICAL_MISSIONS[missionId] as Mission) || null
  );
  const [progress, setProgress] = useState<MissionProgress | null>(null);
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [hintIndex, setHintIndex] = useState(-1);

  const [result, setResult] = useState<{
    correct?: boolean;
    xp_awarded?: number;
    badge_awarded?: string;
    message?: string;
  } | null>(null);

  useEffect(() => {
    async function loadMission() {
      if (!user) return;
      try {
        const { data: dbMission } = await supabase
          .from("missions")
          .select("*")
          .eq("order_number", missionId)
          .maybeSingle();

        if (dbMission) {
          // Merge with canonical metadata
          setMission({
            ...CANONICAL_MISSIONS[missionId],
            ...dbMission,
          });
        }

        const { data: dbProgress } = await supabase
          .from("mission_progress")
          .select("*")
          .eq("player_id", user.id)
          .eq("mission_id", missionId)
          .maybeSingle();

        if (dbProgress) {
          setProgress(dbProgress);
        }
      } catch (err) {
        console.error("Error loading mission detail:", err);
      }
    }

    loadMission();
  }, [user, missionId, supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answer.trim() || submitting) return;

    setSubmitting(true);
    setResult(null);

    try {
      const res = await fetch("/api/missions/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mission_id: missionId,
          answer: answer.trim(),
        }),
      });

      const data = await res.json();
      setResult(data);

      if (data.correct) {
        await refreshProfile();
      }
    } catch (err) {
      setResult({
        correct: false,
        message: "Failed to connect to validation gateway. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!mission) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 font-mono text-center">
        <p className="text-slate-400">MISSION NOT FOUND IN SYSTEM ARCHIVES.</p>
        <Link href="/missions" className="text-cyan-400 mt-4 inline-block hover:underline">
          ← RETURN TO MISSION HUB
        </Link>
      </div>
    );
  }

  const isCompleted = progress?.status === "COMPLETED" || result?.correct;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 font-mono space-y-5">
      {/* Top Workspace Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cyan-500/20 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/missions"
            className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 font-bold uppercase tracking-wider transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>MISSION HUB</span>
          </Link>

          <span className="text-slate-700">|</span>

          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <span>MISSION 0{mission.order_number}: {mission.title}</span>
              <span className="text-xs px-2 py-0.5 rounded border border-cyan-500/40 text-cyan-300 bg-cyan-950/40">
                +{mission.xp_reward} XP
              </span>
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isCompleted && (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-bold bg-emerald-950/60 border border-emerald-500/40 px-3 py-1 rounded">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>CLEARED</span>
            </span>
          )}

          <a
            href={mission.pcap_file}
            download
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40 text-xs transition-colors"
            title="Download offline PCAP"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>PCAP</span>
          </a>
        </div>
      </div>

      {/* Split Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Mission Briefing, Instructions & Challenge Gateway (5 columns) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Briefing Panel */}
          <TerminalPanel
            title="MISSION BRIEF"
            badge={`TIER 0${mission.order_number}`}
            variant="cyan"
          >
            <div className="space-y-3 text-xs leading-relaxed">
              <p className="text-slate-300 font-sans">
                {mission.briefing}
              </p>

              <div className="p-3 bg-cyan-950/30 border border-cyan-500/30 rounded text-cyan-300 space-y-1">
                <div className="flex items-center gap-1.5 font-bold uppercase text-cyan-400 text-[11px]">
                  <Target className="w-3.5 h-3.5" />
                  <span>OBJECTIVE</span>
                </div>
                <p className="font-sans text-xs text-slate-200">
                  {mission.objective}
                </p>
              </div>

              {/* Step-by-Step Instructions */}
              <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold uppercase text-slate-400 text-[11px]">
                  <BookOpen className="w-3.5 h-3.5 text-purple-400" />
                  <span>ANALYSIS GUIDE</span>
                </div>
                <div className="whitespace-pre-line text-slate-400 font-sans text-xs bg-slate-900/60 p-2.5 rounded border border-slate-800">
                  {mission.wireshark_guide}
                </div>
              </div>
            </div>
          </TerminalPanel>

          {/* Challenge & Answer Submission Form */}
          <TerminalPanel
            title="CHALLENGE GATEWAY"
            badge="LIVE VALIDATION"
            variant={isCompleted ? "green" : "cyan"}
          >
            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs font-mono">
              <div>
                <label className="text-cyan-400 font-bold uppercase tracking-wider block mb-1">
                  QUESTION:
                </label>
                <div className="text-slate-100 font-sans bg-slate-900/80 p-3 rounded border border-cyan-500/20 text-xs">
                  {mission.challenge_question}
                </div>
              </div>

              {/* Feedback Alert */}
              {result && (
                <div
                  className={`p-3 rounded border text-xs font-mono ${
                    result.correct
                      ? "bg-emerald-950/70 border-emerald-500/60 text-emerald-300 shadow-green-glow/20"
                      : "bg-rose-950/70 border-rose-500/60 text-rose-300 shadow-red-glow/20"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {result.correct ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-bold uppercase tracking-wider">
                        {result.correct ? "✓ ACCESS GRANTED" : "✕ INCORRECT TELEMETRY"}
                      </p>
                      <p className="text-[11px] mt-0.5">{result.message}</p>
                      {result.xp_awarded && result.xp_awarded > 0 ? (
                        <p className="text-cyan-300 font-bold mt-1">
                          +{result.xp_awarded} XP AWARDED TO OPERATIVE PROFILE
                        </p>
                      ) : null}
                      {result.badge_awarded && (
                        <p className="text-purple-300 font-bold mt-0.5">
                          🎖️ BADGE UNLOCKED: {result.badge_awarded.toUpperCase()}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Answer Input */}
              <CyberInput
                label="OPERATIVE ANSWER"
                name="answer"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Enter case-insensitive answer..."
                disabled={isCompleted || submitting}
                required
              />

              <CyberButton
                type="submit"
                variant={isCompleted ? "green" : "cyan"}
                size="md"
                className="w-full"
                loading={submitting}
                disabled={isCompleted}
                rightIcon={<Send className="w-3.5 h-3.5" />}
              >
                {isCompleted ? "CHALLENGE CLEARED" : "SUBMIT FINDING"}
              </CyberButton>

              {/* Hint System */}
              {mission.hints && mission.hints.length > 0 && (
                <div className="pt-2 border-t border-slate-800 flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setHintIndex((prev) =>
                        prev < (mission.hints?.length || 1) - 1 ? prev + 1 : 0
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs text-amber-400/90 hover:text-amber-300 transition-colors self-start"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                    <span>
                      {hintIndex === -1 ? "NEED A TACTICAL HINT?" : "NEXT HINT"}
                    </span>
                  </button>

                  {hintIndex >= 0 && mission.hints && (
                    <div className="p-2.5 rounded bg-amber-950/30 border border-amber-500/40 text-amber-300 text-xs font-sans">
                      <strong className="font-mono text-amber-400 mr-1.5">
                        HINT #{hintIndex + 1}:
                      </strong>
                      {mission.hints[hintIndex]}
                    </div>
                  )}
                </div>
              )}

              {/* Next Mission Advancement Link */}
              {isCompleted && mission.order_number < 5 && (
                <div className="pt-2 border-t border-slate-800">
                  <Link href={`/missions/${mission.order_number + 1}`}>
                    <CyberButton variant="cyan" size="sm" className="w-full">
                      ADVANCE TO MISSION 0{mission.order_number + 1} →
                    </CyberButton>
                  </Link>
                </div>
              )}
            </form>
          </TerminalPanel>
        </div>

        {/* RIGHT COLUMN: Browser-Based Wireshark Packet Analyzer (7 columns) */}
        <div className="lg:col-span-7">
          <PacketAnalyzer missionId={mission.order_number} />
        </div>
      </div>
    </div>
  );
}

export default function MissionDetailPage() {
  return (
    <AuthGuard requireAuth={true}>
      <MissionDetailContent />
    </AuthGuard>
  );
}
