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
import { ReactionMemeToast, type ReactionToastData } from "@/components/ui/ReactionMemeToast";
import type { Mission, MissionProgress } from "@/types/database";
import {
  Radar,
  ArrowLeft,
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
  ShieldAlert,
  Workflow,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Cpu,
  Radio,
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
      "Welcome Operative. An unidentified workstation beaconed outward across internal subnets. Your task is to inspect the capture file in the Packet Analyzer, isolate the transmission sent from 192.168.10.20, and determine its network protocol.",
    objective:
      "Find the packet sent from 192.168.10.20 in the Packet Analyzer. Identify the protocol name used.",
    wireshark_guide:
      "1. Examine the Packet Table in the right panel.\n2. In the Display Filter bar, type `ip.src == 192.168.10.20` and press Enter.\n3. Click on the packet row in the table to inspect its protocol layers.\n4. Check the Protocol column or the Internet Control Message Protocol layer.",
    suggested_filter: "ip.src == 192.168.10.20",
    challenge_question:
      "What protocol is being used for the packet sent from 192.168.10.20?",
    hints: [
      "STAGE 1 — RECON FILTER: In the Wireshark Display Filter bar on the right, type: `ip.src == 192.168.10.20` and click Apply (or press Enter). This isolates all transmissions originating from host 192.168.10.20.",
      "STAGE 2 — PACKET LOCATING: Examine the filtered Packet Table. You will see Packet #6 sent from 192.168.10.20 to 192.168.10.1. Click on that row to highlight it.",
      "STAGE 3 — EXACT EXTRACTION: Check the 'Protocol' column badge for Packet #6, or expand the bottom layer in the Packet Details tree ('Internet Control Message Protocol'). The answer is: ICMP.",
    ],
    real_world_debrief: {
      threat_scenario:
        "When an attacker establishes initial access on an enterprise workstation, their immediate objective is discovering neighboring internal servers, domain controllers, and gateway routers (Host & Subnet Discovery).",
      soc_workflow:
        "In a real Security Operations Center (SOC), SIEM alerts flag unexplained transmissions from newly attached internal IPs. Analysts pivot into full packet captures (PCAP) to distinguish whether the node is generating benign DHCP/DNS traffic or actively probing internal subnets using ICMP pings or ARP scans.",
      mitre_attack: "Remote System Discovery",
      mitre_technique_id: "T1018",
      tools_used: ["Wireshark", "Zeek (conn.log)", "Suricata IDS", "Splunk ES"],
      takeaway:
        "Never trust internal traffic blindly. Lateral movement and C2 beaconing always start with unexpected protocol traffic from internal endpoints.",
    },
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
      "STAGE 1 — RECON FILTER: Type `icmp` into the filter bar and press Enter (or click the quick preset button [icmp] above the table). This hides hundreds of background TCP/DNS frames.",
      "STAGE 2 — PACKET LOCATING: Look at the filtered packets. Notice there is an 'Echo (ping) request' and an 'Echo (ping) reply'. Click the first packet with Info 'Echo (ping) request'.",
      "STAGE 3 — EXACT EXTRACTION: Look at the 'Source' column in the table, or expand 'Internet Protocol Version 4' in Packet Details to find the Source IP address: 192.168.1.45.",
    ],
    real_world_debrief: {
      threat_scenario:
        "Threat actors use automated ICMP ping sweeps (`nmap -sn 192.168.1.0/24`) to quickly map which enterprise servers are online before launching exploit payloads.",
      soc_workflow:
        "SOC intrusion detection systems (Snort/Suricata) detect ICMP traffic bursts. Responders extract the originating Source IP from the PCAP, correlate it with Active Directory user sessions, and apply firewall isolation rules to quarantine the compromised host.",
      mitre_attack: "Active Scanning: Vulnerability & Ping Scanning",
      mitre_technique_id: "T1595.002",
      tools_used: ["Wireshark", "Snort", "Suricata", "Arkime (Moloch)", "Palo Alto Networks"],
      takeaway:
        "ICMP is often allowed through internal firewalls for network troubleshooting, making it a prime vector for reconnaissance and covert tunneling if left unmonitored.",
    },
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
      "STAGE 1 — RECON FILTER: Apply the display filter: `dns`. This filters out TCP/UDP transport noise and displays only Domain Name System queries and responses.",
      "STAGE 2 — PACKET LOCATING: In the filtered table, look for the response packet (Info starts with 'Standard query response ... A update-server.cyberlab.internal'). Click to select it.",
      "STAGE 3 — EXACT EXTRACTION: In the Packet Details panel, expand the 'Domain Name System (response)' layer, then inspect the 'Resolved Answer IP' or 'Answer RDATA' field. Enter the IP: 10.240.12.88.",
    ],
    real_world_debrief: {
      threat_scenario:
        "Over 90% of modern malware families (including Cobalt Strike, Emotet, and LockBit) use DNS to resolve Command & Control (C2) domains or execute DNS tunneling to bypass perimeter defenses.",
      soc_workflow:
        "Threat hunters analyze DNS request/response logs (such as Zeek `dns.log`) to uncover suspicious domain queries, measure beaconing intervals, and immediately sinkhole the resolved IP address across enterprise DNS firewalls (Cisco Umbrella / Cloudflare Gateway).",
      mitre_attack: "Application Layer Protocol: DNS",
      mitre_technique_id: "T1071.004",
      tools_used: ["Wireshark", "Zeek (dns.log)", "Cisco Umbrella", "PassiveTotal", "VirusTotal"],
      takeaway:
        "DNS is the backbone of cyber threat hunting. Monitoring DNS responses is one of the most effective ways to identify malware before it downloads malicious payloads.",
    },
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
      "STAGE 1 — RECON FILTER: Type the filter: `tcp.flags.syn == 1 && tcp.flags.ack == 0` and press Enter. This isolates the very first packet of the TCP 3-way handshake.",
      "STAGE 2 — PACKET LOCATING: Select the resulting SYN packet from the table. Look down at the Packet Details panel and locate the 'Transmission Control Protocol' (TCP) header layer.",
      "STAGE 3 — EXACT EXTRACTION: Expand the TCP header layer. Inspect the 'Destination Port' field. Look for the standard secure web port number: 443.",
    ],
    real_world_debrief: {
      threat_scenario:
        "Penetration testers and adversaries run stealth SYN scans (`nmap -sS`) to discover open listening services without completing full TCP connections, attempting to avoid application logging.",
      soc_workflow:
        "SOC analysts reconstruct TCP handshake states: SYN (client initiating) → SYN-ACK (server accepting) → ACK (connection established). If repeated half-open handshakes (SYN followed by immediate RST) appear across hundreds of ports, it indicates active port scanning.",
      mitre_attack: "Network Service Discovery",
      mitre_technique_id: "T1046",
      tools_used: ["Wireshark", "Zeek (conn.log flags S0/SF)", "Tcpdump", "Nmap", "Corelight"],
      takeaway:
        "Understanding TCP state flags (SYN, ACK, FIN, RST) is fundamental to network defense. It allows security analysts to distinguish between legitimate user sessions and unauthorized port scanning.",
    },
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
      "STAGE 1 — RECON FILTER: Filter the traffic by typing `tcp.port == 8443` into the display filter bar. This zeroes in on the suspicious non-standard high-port communication stream.",
      "STAGE 2 — PACKET LOCATING: Look for the packet carrying payload data with flags `[PSH, ACK]`. Click to select it and look down at the bottom 'RAW PACKET BYTES' panel.",
      "STAGE 3 — EXACT EXTRACTION: In the Packet Bytes hex dump, read the ASCII text column on the right side. Scan down until you see the secret string starting with 'FLAG{'. Submit: FLAG{PACKET_MASTER_HUNTER_2026}.",
    ],
    real_world_debrief: {
      threat_scenario:
        "Data exfiltration over non-standard high ports (like 8443 or 8080) is an attacker evasion tactic designed to bypass perimeter egress filters that only monitor standard ports 80/443.",
      soc_workflow:
        "Network forensics analysts use Wireshark's 'Follow TCP Stream' and raw hex/ASCII inspection to reconstruct exfiltrated documents, extract stolen API keys or database dumps, and determine the exact scope of a data breach for regulatory reporting.",
      mitre_attack: "Exfiltration Over Alternative Protocol",
      mitre_technique_id: "T1048.003",
      tools_used: ["Wireshark (Follow Stream)", "NetworkMiner", "CyberChef", "Suricata DLP", "Elastic Security"],
      takeaway:
        "Deep packet inspection (DPI) of payload bytes is crucial. Port numbers can be spoofed, but examining the raw data bytes reveals the exact truth of what was transmitted.",
    },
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
  const [activeFilter, setActiveFilter] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [hintIndex, setHintIndex] = useState(-1);
  const [copiedFilter, setCopiedFilter] = useState(false);
  const [showDebriefPreview, setShowDebriefPreview] = useState(false);

  // Meme Reaction Toast state
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [activeReaction, setActiveReaction] = useState<ReactionToastData | null>(null);

  // Beginner teaching helper hints
  const answerHelp = {
    1: { placeholder: "e.g. DNS or ICMP", example: "Protocol name (e.g. DNS)" },
    2: { placeholder: "e.g. 192.168.1.45", example: "IPv4 address of the ping sender" },
    3: { placeholder: "e.g. 10.240.12.88", example: "IPv4 address returned in DNS answer" },
    4: { placeholder: "e.g. 443", example: "Target destination port number" },
    5: { placeholder: "e.g. FLAG{...}", example: "Full exfiltrated flag starting with FLAG{" },
  }[missionId] || { placeholder: "Enter answer...", example: "Look at packet details" };

  // Auto-dismiss reaction toast after 5 seconds
  useEffect(() => {
    if (!activeReaction) return;
    const timer = setTimeout(() => {
      setActiveReaction(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [activeReaction]);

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

        // Always merge with canonical metadata so hints & debriefs are guaranteed
        setMission({
          ...(dbMission || {}),
          ...CANONICAL_MISSIONS[missionId],
        } as Mission);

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
        setActiveReaction({
          image: "/reactions/t4.jpg",
          title: "MASS! OBJECTIVE CLEARED!",
          subtitle: "Brilliant analysis, Operative! Telemetry verified.",
          variant: "correct",
        });
        await refreshProfile();
      } else {
        const nextWrong = wrongAttempts + 1;
        setWrongAttempts(nextWrong);

        if (nextWrong <= 3) {
          // First 3 wrong attempts -> t1.jpg
          setActiveReaction({
            image: "/reactions/t1.jpg",
            title: "THAMBI THAPPU!",
            subtitle: `Wrong finding (Attempt #${nextWrong}). Re-check the display filter!`,
            variant: "wrong",
          });
        } else if (nextWrong <= 5) {
          // Next 2 attempts (4 and 5) -> t2.jpg
          setActiveReaction({
            image: "/reactions/t2.jpg",
            title: "ENNA PA ITHU...",
            subtitle: `Wrong finding (Attempt #${nextWrong}). Inspect the packet layers closely!`,
            variant: "wrong",
          });
        } else {
          // More than 5 (6th attempt onwards) -> t3.jpg
          setActiveReaction({
            image: "/reactions/t3.jpg",
            title: "NAAN ONU AZHUVALIYE... KANN VERKUDHU!",
            subtitle: `Wrong finding (Attempt #${nextWrong}). Check the Tactical Hints above!`,
            variant: "wrong",
          });
        }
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

  const copyFilter = (text?: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedFilter(true);
    setTimeout(() => setCopiedFilter(false), 2000);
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
      {/* Top Breadcrumb Navigation */}
      <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-3">
        <Link
          href="/missions"
          className="inline-flex items-center gap-1.5 text-slate-400 hover:text-cyan-400 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>RETURN TO MISSIONS HUB</span>
        </Link>

        <div className="flex items-center gap-3">
          <span className="text-slate-500 uppercase">
            XP BOUNTY: <strong className="text-cyan-400">{mission.xp_reward} XP</strong>
          </span>
          <span className="text-slate-700">|</span>
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              mission.difficulty === "BEGINNER"
                ? "bg-emerald-950/60 border border-emerald-500/40 text-emerald-400"
                : mission.difficulty === "INTERMEDIATE"
                ? "bg-amber-950/60 border border-amber-500/40 text-amber-400"
                : "bg-rose-950/60 border border-rose-500/40 text-rose-400"
            }`}
          >
            {mission.difficulty}
          </span>
        </div>
      </div>

      {/* Classroom Teaching & Beginner Walkthrough Banner */}
      <div className="p-4 rounded-xl bg-gradient-to-r from-cyan-950/40 to-slate-900/40 border border-cyan-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-sm font-sans text-slate-200 shadow-lg">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 shrink-0 text-lg">
            🎓
          </div>
          <div>
            <span className="font-bold text-cyan-300 text-sm sm:text-base block">
              Beginner Lab Walkthrough (Teaching Mode)
            </span>
            <p className="text-slate-300 mt-1 text-xs sm:text-sm leading-relaxed">
              <strong className="text-white">1. Read Goal:</strong> Look at the objective on the left. &nbsp;•&nbsp;
              <strong className="text-cyan-300">2. Apply Filter:</strong> Click <span className="text-cyan-300 font-mono font-bold bg-slate-900/80 px-1.5 py-0.5 rounded border border-cyan-500/30">⚡ Apply to Wireshark</span> to isolate packets. &nbsp;•&nbsp;
              <strong className="text-emerald-400">3. Find & Submit:</strong> Click a packet row on the right and type your answer!
            </p>
          </div>
        </div>
      </div>

      {/* Main Split Grid: 5 Columns Left (Briefing/Submission/Debrief) | 7 Columns Right (Wireshark Analyzer) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Mission Briefing, Objectives, Hints & Answer Gateway */}
        <div className="lg:col-span-5 space-y-5">
          {/* Mission Briefing Panel */}
          <TerminalPanel
            title={`MISSION 0${mission.order_number}: ${mission.title.toUpperCase()}`}
            badge={isCompleted ? "COMPLETED" : "ACTIVE EXERCISE"}
            variant={isCompleted ? "green" : "cyan"}
          >
            <div className="space-y-4 text-sm font-sans">
              <div>
                <p className="text-cyan-400 font-bold text-sm sm:text-base">{mission.subtitle}</p>
                <p className="text-slate-300 mt-1.5 leading-relaxed text-xs sm:text-sm">
                  {mission.briefing}
                </p>
              </div>

              {/* Primary Objective Banner */}
              <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-500/40 space-y-1 shadow-sm">
                <div className="flex items-center gap-2 font-bold uppercase text-cyan-300 text-xs sm:text-sm font-mono">
                  <Target className="w-4 h-4 text-cyan-400" />
                  <span>🎯 YOUR GOAL</span>
                </div>
                <p className="text-sm sm:text-base font-semibold text-white leading-relaxed">
                  {mission.objective}
                </p>
              </div>

              {/* Step-by-Step Instructions */}
              <div className="pt-2 border-t border-slate-800 space-y-2">
                <div className="flex items-center gap-2 font-bold uppercase text-slate-300 text-xs sm:text-sm font-mono">
                  <BookOpen className="w-4 h-4 text-purple-400" />
                  <span>HOW TO SOLVE IN WIRESHARK</span>
                </div>
                <div className="whitespace-pre-line text-slate-300 text-xs sm:text-sm bg-slate-900/80 p-3.5 rounded-xl border border-slate-800 leading-relaxed font-sans">
                  {mission.wireshark_guide}
                </div>
              </div>

              {/* Suggested Filter Quick-Apply & Quick-Copy */}
              {mission.suggested_filter && (
                <div className="p-3 rounded-xl bg-slate-900/90 border border-cyan-500/30 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 overflow-x-auto">
                    <Filter className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span className="text-xs text-slate-400 font-mono">FILTER:</span>
                    <code className="text-cyan-300 text-sm sm:text-base font-bold font-mono bg-slate-950 px-2 py-1 rounded-md border border-slate-800">
                      {mission.suggested_filter}
                    </code>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveFilter(mission.suggested_filter || "")}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all shadow-md shadow-cyan-500/20 active:scale-95"
                      title="Apply this filter directly into the Wireshark table"
                    >
                      <span>⚡ Apply to Wireshark</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyFilter(mission.suggested_filter)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors shrink-0"
                      title="Copy filter to clipboard"
                    >
                      {copiedFilter ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </TerminalPanel>

          {/* Challenge & Answer Submission Form */}
          <TerminalPanel
            title="SUBMIT YOUR ANSWER"
            badge="EXERCISE CHALLENGE"
            variant={isCompleted ? "green" : "cyan"}
          >
            <form onSubmit={handleSubmit} className="space-y-4 text-sm font-sans">
              <div>
                <label className="text-cyan-300 font-bold uppercase tracking-wider block mb-1.5 text-xs font-mono">
                  QUESTION:
                </label>
                <div className="text-white font-medium bg-slate-900/90 p-4 rounded-xl border border-cyan-500/30 text-sm sm:text-base leading-relaxed">
                  {mission.challenge_question}
                </div>
              </div>

              {/* Feedback Alert */}
              {result && (
                <div
                  className={`p-4 rounded-xl border text-sm font-sans ${
                    result.correct
                      ? "bg-emerald-950/70 border-emerald-500/60 text-emerald-200 shadow-green-glow/20"
                      : "bg-rose-950/70 border-rose-500/60 text-rose-200 shadow-red-glow/20"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {result.correct ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-bold text-base">
                        {result.correct
                          ? "🎉 CHALLENGE CLEARED!"
                          : "❌ NOT QUITE RIGHT — TRY AGAIN"}
                      </p>
                      <p className="text-xs sm:text-sm mt-1 text-slate-200">
                        {result.message}
                      </p>
                      {result.correct && result.xp_awarded && (
                        <div className="mt-2 flex items-center gap-2 font-mono">
                          <span className="px-2.5 py-1 rounded-md bg-emerald-900/70 text-emerald-300 text-xs font-bold">
                            +{result.xp_awarded} XP EARNED
                          </span>
                          {result.badge_awarded && (
                            <span className="px-2.5 py-1 rounded-md bg-cyan-900/70 text-cyan-300 text-xs font-bold">
                              ★ BADGE UNLOCKED: {result.badge_awarded.toUpperCase()}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Answer Input */}
              <div className="space-y-2">
                <label className="text-slate-300 font-bold uppercase tracking-wider block text-xs font-mono">
                  YOUR ANSWER:
                </label>
                <input
                  type="text"
                  name="answer"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder={answerHelp.placeholder}
                  disabled={isCompleted || submitting}
                  required
                  className="w-full bg-slate-950 text-white text-base sm:text-lg font-mono px-4 py-3 rounded-xl border border-cyan-500/30 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 disabled:opacity-50 transition-all placeholder:text-slate-500 placeholder:font-sans"
                />
                <div className="flex items-center gap-1.5 text-xs text-slate-300 font-sans px-1">
                  <span className="text-cyan-400 font-bold font-mono">💡 FORMAT:</span>
                  <span>{answerHelp.example}</span>
                </div>
              </div>

              <CyberButton
                type="submit"
                variant={isCompleted ? "green" : "cyan"}
                size="md"
                className="w-full py-3 text-sm sm:text-base font-bold shadow-lg"
                loading={submitting}
                disabled={isCompleted}
                rightIcon={<Send className="w-4 h-4" />}
              >
                {isCompleted ? "🎉 EXERCISE CLEARED" : "🚀 CHECK MY ANSWER"}
              </CyberButton>

              {/* Interactive Progressive Hints Hub */}
              {mission.hints && mission.hints.length > 0 && (
                <div className="pt-3 border-t border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs sm:text-sm text-amber-400 font-bold uppercase tracking-wider font-mono">
                      <Lightbulb className="w-4 h-4" />
                      <span>NEED A HINT?</span>
                    </div>
                    <span className="text-xs text-slate-400 font-mono">
                      {hintIndex >= 0 ? `HINT ${hintIndex + 1} OF ${mission.hints.length}` : "3 TIERS"}
                    </span>
                  </div>

                  {/* Hint Level Selector Pills */}
                  <div className="grid grid-cols-3 gap-2">
                    {mission.hints.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setHintIndex(hintIndex === idx ? -1 : idx)}
                        className={`py-2 px-2 text-xs sm:text-sm rounded-lg border font-mono transition-all flex items-center justify-center gap-1 ${
                          hintIndex === idx
                            ? "bg-amber-500/20 border-amber-400 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.2)] font-bold"
                            : "bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                        }`}
                      >
                        <span>{idx === 0 ? "💡 1. Filter" : idx === 1 ? "🔍 2. Packet" : "🎯 3. Format"}</span>
                      </button>
                    ))}
                  </div>

                  {/* Active Hint Content Card */}
                  {hintIndex >= 0 && mission.hints[hintIndex] && (
                    <div className="p-3.5 rounded-xl bg-amber-950/25 border border-amber-500/40 text-amber-200 text-xs sm:text-sm font-sans space-y-1.5 animate-fadeIn">
                      <div className="flex items-center justify-between text-xs font-mono font-bold text-amber-400">
                        <span>
                          {hintIndex === 0 && "STAGE 1: WHAT FILTER TO USE"}
                          {hintIndex === 1 && "STAGE 2: WHERE TO LOOK IN PACKET"}
                          {hintIndex === 2 && "STAGE 3: EXACT ANSWER EXTRACTION"}
                        </span>
                        <button
                          type="button"
                          onClick={() => setHintIndex((prev) => (prev < mission.hints!.length - 1 ? prev + 1 : 0))}
                          className="text-xs underline hover:text-amber-300"
                        >
                          Next Hint →
                        </button>
                      </div>
                      <p className="leading-relaxed text-amber-100">{mission.hints[hintIndex]}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Next Mission Advancement Link */}
              {isCompleted && mission.order_number < 5 && (
                <div className="pt-2 border-t border-slate-800">
                  <Link href={`/missions/${mission.order_number + 1}`}>
                    <CyberButton variant="cyan" size="md" className="w-full py-3 text-sm sm:text-base font-bold">
                      NEXT EXERCISE: MISSION 0{mission.order_number + 1} →
                    </CyberButton>
                  </Link>
                </div>
              )}
            </form>
          </TerminalPanel>

          {/* REAL-WORLD CYBER DEFENSE DEBRIEF (Clean, friendly card) */}
          {mission.real_world_debrief && (
            <TerminalPanel
              title="REAL-WORLD CYBERSECURITY"
              badge="SOC FIELD STORY"
              variant={isCompleted ? "green" : "purple"}
            >
              <div className="space-y-4 text-xs sm:text-sm font-sans">
                {/* Header Banner */}
                <div
                  className={`p-3.5 rounded-xl border ${
                    isCompleted
                      ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-200"
                      : "bg-purple-950/40 border-purple-500/40 text-purple-200"
                  }`}
                >
                  <div className="flex items-center gap-2 font-mono font-bold text-xs sm:text-sm mb-1">
                    <ShieldAlert className="w-4 h-4 text-cyan-400" />
                    <span>How Real Security Analysts Use This</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed text-xs sm:text-sm">
                    {mission.real_world_debrief.threat_scenario}
                  </p>
                </div>

                {/* SOC Analyst Workflow */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 font-mono text-xs sm:text-sm font-bold text-cyan-400 uppercase">
                    <Workflow className="w-4 h-4 text-cyan-400" />
                    <span>Real SOC Analyst Workflow</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-300 leading-relaxed text-xs sm:text-sm">
                    {mission.real_world_debrief.soc_workflow}
                  </div>
                </div>

                {/* MITRE ATT&CK & Forensics Tools Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono text-xs">
                  {/* MITRE ATT&CK */}
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between">
                    <span className="text-slate-400 uppercase font-bold text-[11px]">
                      MITRE ATT&CK Technique
                    </span>
                    <span className="text-purple-300 font-bold mt-1 text-xs sm:text-sm">
                      {mission.real_world_debrief.mitre_attack}
                    </span>
                    <span className="text-slate-500 text-[11px] mt-0.5">
                      ID: {mission.real_world_debrief.mitre_technique_id}
                    </span>
                  </div>

                  {/* Industry Tools */}
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between">
                    <span className="text-slate-400 uppercase font-bold text-[11px]">
                      Industry Forensics Tools
                    </span>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {mission.real_world_debrief.tools_used.map((tool) => (
                        <span
                          key={tool}
                          className="px-2 py-0.5 rounded-md bg-slate-800 text-cyan-300 text-xs"
                        >
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Tactical Takeaway */}
                <div className="p-3 rounded-xl bg-slate-950 border border-cyan-500/20 text-slate-300 text-xs sm:text-sm leading-relaxed">
                  <span className="font-mono font-bold text-cyan-400 mr-2 uppercase">
                    Key Cybersecurity Takeaway:
                  </span>
                  {mission.real_world_debrief.takeaway}
                </div>
              </div>
            </TerminalPanel>
          )}
        </div>

        {/* RIGHT COLUMN: Browser-Based Wireshark Packet Analyzer (7 columns) */}
        <div className="lg:col-span-7">
          <PacketAnalyzer
            missionId={mission.order_number}
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
          />
        </div>
      </div>

      {/* Floating 5-Second Reaction Meme Toast on the Side */}
      <ReactionMemeToast
        reaction={activeReaction}
        onClose={() => setActiveReaction(null)}
        durationMs={5000}
      />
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
