import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { CyberBackground } from "@/components/layout/CyberBackground";

export const metadata: Metadata = {
  title: "PACKET HUNTER — Gamified Wireshark Cybersecurity Lab",
  description:
    "College beginner cybersecurity training platform featuring real Wireshark missions, operative identity, XP progression, and live leaderboard.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen flex flex-col bg-cyber-bg text-slate-100 antialiased selection:bg-cyan-500/30 selection:text-white">
        {/* Subtle Cyber Grid Background & Scanlines */}
        <div className="fixed inset-0 cyber-grid pointer-events-none z-0 opacity-40" />
        <div className="fixed inset-0 scanlines pointer-events-none z-0 opacity-20" />

        {/* Dynamic OGL Particles Background */}
        <CyberBackground />

        {/* Global Navigation */}
        <Navbar />

        {/* Main Content Viewport */}
        <main className="relative z-10 flex-1 flex flex-col">{children}</main>

        {/* Footer */}
        <footer className="relative z-10 border-t border-slate-900 bg-slate-950/80 py-6 text-center text-xs font-mono text-slate-500">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div>
              <span className="text-cyan-400 font-bold">◈ PACKET HUNTER</span> // SECURE NETWORK TRAINING ENVIRONMENT
            </div>
            <div>
              SUPABASE AUTH &bull; ROW LEVEL SECURITY &bull; REAL-TIME TELEMETRY
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
