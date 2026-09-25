import Link from "next/link";
import { CyberButton } from "@/components/ui/CyberButton";
import {
  Radar,
  Shield,
  Trophy,
  ArrowRight,
  Terminal,
  Activity,
  Lock,
  Cpu,
  Radio,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 py-12 lg:py-20 font-mono">
      {/* Hero Badge */}
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-cyan-500/30 bg-cyan-950/40 text-cyan-300 text-xs mb-8 shadow-cyan-glow/20">
        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
        <span className="tracking-widest font-semibold uppercase">
          CYBERSECURITY INVESTIGATION LAB &bull; ACADEMIC TIER
        </span>
      </div>

      {/* Main Title */}
      <div className="text-center max-w-4xl mx-auto space-y-4">
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white uppercase">
          <span className="block text-slate-100">PACKET</span>
          <span className="block bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent cyber-glow">
            HUNTER
          </span>
        </h1>

        <p className="text-sm sm:text-lg text-slate-400 tracking-wider max-w-2xl mx-auto font-sans leading-relaxed">
          TRACE. ANALYZE. INVESTIGATE. Master real Wireshark network protocol analysis through gamified tactical missions.
        </p>

        {/* Quick Stats Pill */}
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-8 pt-4 text-xs font-mono text-cyan-400/90">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-cyan-400" />
            <span>5 MISSIONS</span>
          </div>
          <span className="text-slate-700 hidden sm:inline">&bull;</span>
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <span>2500+ XP AVAILABLE</span>
          </div>
          <span className="text-slate-700 hidden sm:inline">&bull;</span>
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-purple-400" />
            <span>LIVE LEADERBOARD</span>
          </div>
        </div>

        {/* CTA Action Buttons */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/missions">
            <CyberButton
              variant="cyan"
              size="lg"
              className="w-full sm:w-auto font-bold"
              rightIcon={<ArrowRight className="w-5 h-5" />}
            >
              START THE LAB
            </CyberButton>
          </Link>

          <Link href="/leaderboard">
            <CyberButton
              variant="outline"
              size="lg"
              className="w-full sm:w-auto"
              leftIcon={<Trophy className="w-4 h-4" />}
            >
              VIEW LEADERBOARD
            </CyberButton>
          </Link>
        </div>
      </div>

      {/* Cyber SOC Command Features Preview */}
      <div className="mt-16 sm:mt-24 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl w-full">
        {/* Card 1 */}
        <div className="relative rounded-md bg-slate-950/70 border border-cyan-500/20 p-5 backdrop-blur-sm hover:border-cyan-500/50 transition-all group">
          <div className="w-10 h-10 rounded border border-cyan-500/40 bg-cyan-950/30 flex items-center justify-center text-cyan-400 mb-4 group-hover:scale-105 transition-transform">
            <Radar className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">
            01 // Synthetic Traffic PCAPs
          </h3>
          <p className="text-xs text-slate-400 font-sans leading-relaxed">
            Download safe, controlled packet captures tailored specifically for hands-on Wireshark investigation.
          </p>
        </div>

        {/* Card 2 */}
        <div className="relative rounded-md bg-slate-950/70 border border-cyan-500/20 p-5 backdrop-blur-sm hover:border-cyan-500/50 transition-all group">
          <div className="w-10 h-10 rounded border border-purple-500/40 bg-purple-950/30 flex items-center justify-center text-purple-400 mb-4 group-hover:scale-105 transition-transform">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">
            02 // Supabase Auth & RLS
          </h3>
          <p className="text-xs text-slate-400 font-sans leading-relaxed">
            Production-grade identity with strict server-side XP verification and unforgeable database constraints.
          </p>
        </div>

        {/* Card 3 */}
        <div className="relative rounded-md bg-slate-950/70 border border-cyan-500/20 p-5 backdrop-blur-sm hover:border-cyan-500/50 transition-all group">
          <div className="w-10 h-10 rounded border border-emerald-500/40 bg-emerald-950/30 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-105 transition-transform">
            <Cpu className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">
            03 // Five Tactical Missions
          </h3>
          <p className="text-xs text-slate-400 font-sans leading-relaxed">
            From packet inspection and display filters to DNS analysis, TCP handshakes, and final threat isolation.
          </p>
        </div>
      </div>
    </div>
  );
}
