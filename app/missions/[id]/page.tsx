"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AuthGuard, useAuth } from "@/components/auth/AuthGuard";
import { createClient } from "@/lib/supabase/client";
import { TerminalPanel } from "@/components/ui/TerminalPanel";
import { CyberButton } from "@/components/ui/CyberButton";
import { CyberInput } from "@/components/ui/CyberInput";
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
      "Welcome Operative. An unidentified workstation beaconed outward to an external server. Your task is to inspect the capture file, identify the transmission frame, and verify the network protocol used.",
    objective:
      "Locate the packet transmitted from 192.168.1.10 to 8.8.8.8 and identify the protocol name.",
    wireshark_guide:
      "1. Download and open the PCAP capture.\n2. Review the Packet List columns: No., Time, Source, Destination, Protocol, Length, Info.\n3. Find the frame where Source IP is 192.168.1.10 and Destination is 8.8.8.8.\n4. Examine the Protocol column or Packet Details window.",
    suggested_filter: "ip.src == 192.168.1.10 && ip.dst == 8.8.8.8",
    challenge_question:
      "What protocol is being used for the transmission from 192.168.1.10 to 8.8.8.8?",
    hints: [
      "Check the Protocol column in the main packet list table.",
      "The destination port is 53, which corresponds to Domain Name System queries.",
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
      "SOC sensors triggered an alert on ICMP echo flood requests traversing internal subnets. Filter through the congested traffic capture to pinpoint the originating node.",
    objective:
      "Apply an ICMP filter in Wireshark and identify the Source IP address issuing the Echo (ping) requests.",
    wireshark_guide:
      "1. Open the PCAP file in Wireshark.\n2. In the top filter bar, enter the display filter `icmp` and press Enter.\n3. Locate the frame with Info: `Echo (ping) request`.\n4. Extract the Source IP address from the frame.",
    suggested_filter: "icmp",
    challenge_question:
      "What is the Source IP address sending the ICMP Echo (ping) request?",
    hints: [
      "Type `icmp` into the green filter bar at the top of Wireshark to filter out TCP and UDP packets.",
      "Inspect the Source column for the ping request frame.",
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
      "1. Open the PCAP file.\n2. Filter by `dns` or `dns.flags.response == 1`.\n3. Expand the `Domain Name System (response)` packet details.\n4. Under Answers, find the IPv4 address assigned to the host.",
    suggested_filter: "dns.flags.response == 1",
    challenge_question:
      "What IP address was returned in the DNS response for update-server.cyberlab.internal?",
    hints: [
      "Apply the filter `dns` and locate the response packet corresponding to the query.",
      "Expand the 'Answers' tree inside the Packet Details pane to see the resolved IP address.",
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
      "1. Open the PCAP in Wireshark.\n2. Filter by `tcp.flags.syn == 1 && tcp.flags.ack == 0` to find handshake connection requests.\n3. In Packet Details, inspect Transmission Control Protocol -> Destination Port.",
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
      "EMERGENCY PROTOCOL ACTIVATED: High-volume exfiltration identified over an unconventional port. Trace the stream, reconstruct the TCP flow, and extract the secret flag string.",
    objective:
      "Follow the suspicious TCP stream to uncover the secret flag format: FLAG{...}",
    wireshark_guide:
      "1. Open the PCAP file.\n2. Filter for non-standard ports or examine Protocol Hierarchy (Statistics -> Protocol Hierarchy).\n3. Right-click the suspicious TCP stream and select `Follow -> TCP Stream`.\n4. Search for the ASCII flag.",
    suggested_filter: "tcp.port == 8443 || tcp.payload",
    challenge_question:
      "What is the secret flag retrieved from the suspicious stream payload?",
    hints: [
      "Filter for `tcp.port == 8443` or look for large payloads.",
      "Use 'Follow TCP Stream' in Wireshark to read ASCII communication text.",
      "The answer is formatted like FLAG{...}",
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
  const [copiedFilter, setCopiedFilter] = useState(false);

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
          setMission(dbMission);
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

  const copyFilter = (text?: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedFilter(true);
    setTimeout(() => setCopiedFilter(false), 2000);
  };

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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 font-mono space-y-6">
      {/* Breadcrumb Navigation */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <Link
          href="/missions"
          className="inline-flex items-center gap-2 text-xs text-cyan-400 hover:text-cyan-300 font-bold uppercase tracking-wider transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>RETURN TO MISSION HUB</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-500 uppercase">TIER CLEARANCE</span>
          <span className="text-xs font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded">
            LEVEL 0{mission.order_number}
          </span>
        </div>
      </div>

      {/* Mission Banner Header */}
      <div className="p-6 rounded-md bg-slate-950/80 border border-cyan-500/30 backdrop-blur-md relative overflow-hidden">
        <span className="absolute -top-1 -left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-cyan-400" />
        <span className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-cyan-400" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs text-cyan-400 uppercase font-bold tracking-widest block">
              TACTICAL OPERATION 0{mission.order_number}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white uppercase tracking-wider">
              {mission.title}
            </h1>
            <p className="text-xs text-cyan-300 font-mono">
              // {mission.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-4 border-t sm:border-t-0 sm:border-l border-slate-800 pt-3 sm:pt-0 sm:pl-6">
            <div>
              <span className="text-[10px] text-slate-500 uppercase tracking-widest block">
                REWARD
              </span>
              <span className="text-lg font-bold text-cyan-400">
                +{mission.xp_reward} XP
              </span>
            </div>
            {isCompleted && (
              <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-bold bg-emerald-950/60 border border-emerald-500/40 px-3 py-1.5 rounded">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>CLEARED</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Two Column Layout: Guide & Challenge Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Briefing & Wireshark Guide */}
        <div className="lg:col-span-2 space-y-6">
          {/* Briefing */}
          <TerminalPanel title="MISSION BRIEFING" badge="CLASSIFIED" variant="cyan">
            <div className="space-y-3 text-xs sm:text-sm">
              <p className="text-slate-300 font-sans leading-relaxed">
                {mission.briefing}
              </p>
              <div className="p-3 bg-cyan-950/20 border border-cyan-500/20 rounded text-cyan-300">
                <span className="font-bold text-xs uppercase block text-cyan-400 mb-1">
                  TACTICAL OBJECTIVE:
                </span>
                {mission.objective}
              </div>
            </div>
          </TerminalPanel>

          {/* Wireshark Guide */}
          <TerminalPanel
            title="WIRESHARK FIELD MANUAL"
            badge="PROTOCOL DOCS"
            variant="purple"
          >
            <div className="space-y-4 text-xs font-mono">
              <div className="whitespace-pre-line text-slate-300 font-sans leading-relaxed">
                {mission.wireshark_guide}
              </div>

              {mission.suggested_filter && (
                <div className="mt-3 p-3 rounded bg-slate-900/90 border border-cyan-500/30 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 overflow-x-auto">
                    <Filter className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="text-[11px] text-slate-400 shrink-0">FILTER:</span>
                    <code className="text-cyan-300 font-bold text-xs whitespace-nowrap">
                      {mission.suggested_filter}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyFilter(mission.suggested_filter)}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-cyan-300 shrink-0 transition-colors"
                    title="Copy filter to clipboard"
                  >
                    {copiedFilter ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              )}

              {/* PCAP Download Banner */}
              <div className="pt-2 flex items-center justify-between border-t border-slate-800">
                <span className="text-xs text-slate-400">
                  TRAINING CAPTURE (PCAP)
                </span>
                <a
                  href={mission.pcap_file}
                  download
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-cyan-950/40 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-900/40 hover:text-white text-xs transition-all"
                >
                  <FileDown className="w-3.5 h-3.5 text-cyan-400" />
                  <span>DOWNLOAD PCAP</span>
                </a>
              </div>
            </div>
          </TerminalPanel>
        </div>

        {/* Right Column: Challenge Submission Terminal */}
        <div className="space-y-6">
          <TerminalPanel
            title="CHALLENGE GATEWAY"
            badge="LIVE VALIDATION"
            variant="cyan"
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs text-cyan-400 font-bold uppercase tracking-wider block mb-1.5">
                  MISSION QUESTION:
                </label>
                <p className="text-xs text-slate-200 font-sans bg-slate-900/60 p-3 rounded border border-slate-800">
                  {mission.challenge_question}
                </p>
              </div>

              {/* Submission Result Feedback */}
              {result && (
                <div
                  className={`p-3 rounded border text-xs font-mono ${
                    result.correct
                      ? "bg-emerald-950/60 border-emerald-500/60 text-emerald-300 shadow-green-glow/20"
                      : "bg-rose-950/60 border-rose-500/60 text-rose-300 shadow-red-glow/20"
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

              {/* Input */}
              <CyberInput
                label="OPERATIVE ANSWER"
                name="answer"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Enter case-insensitive answer..."
                disabled={isCompleted || submitting}
                required
              />

              {/* Submit CTA */}
              <CyberButton
                type="submit"
                variant={isCompleted ? "green" : "cyan"}
                size="md"
                className="w-full"
                loading={submitting}
                disabled={isCompleted}
                rightIcon={<Send className="w-3.5 h-3.5" />}
              >
                {isCompleted ? "CHALLENGE SOLVED" : "SUBMIT ANSWER"}
              </CyberButton>

              {/* Hint System */}
              {mission.hints && mission.hints.length > 0 && (
                <div className="pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() =>
                      setHintIndex((prev) =>
                        prev < (mission.hints?.length || 1) - 1 ? prev + 1 : 0
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs text-amber-400/90 hover:text-amber-300 transition-colors"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                    <span>
                      {hintIndex === -1 ? "NEED A TACTICAL HINT?" : "NEXT HINT"}
                    </span>
                  </button>

                  {hintIndex >= 0 && mission.hints && (
                    <div className="mt-2 p-2.5 rounded bg-amber-950/20 border border-amber-500/30 text-amber-300 text-xs font-sans">
                      <span className="font-bold font-mono text-amber-400 mr-1.5">
                        HINT #{hintIndex + 1}:
                      </span>
                      {mission.hints[hintIndex]}
                    </div>
                  )}
                </div>
              )}

              {/* Progression Link when complete */}
              {isCompleted && mission.order_number < 5 && (
                <div className="pt-3 border-t border-slate-800">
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
