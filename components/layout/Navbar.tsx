"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/AuthGuard";
import { CyberButton } from "@/components/ui/CyberButton";
import {
  Shield,
  Trophy,
  Radar,
  User as UserIcon,
  Menu,
  X,
  Radio,
  Edit3,
  Check,
  RotateCcw,
} from "lucide-react";

export function Navbar() {
  const pathname = usePathname();
  const { profile, updateUsername, signOut } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [nameModalOpen, setNameModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [savingName, setSavingName] = useState(false);

  const navLinks = [
    { href: "/missions", label: "MISSIONS", icon: <Radar className="w-4 h-4" /> },
    { href: "/leaderboard", label: "LEADERBOARD", icon: <Trophy className="w-4 h-4" /> },
    { href: "/profile", label: "PROFILE", icon: <UserIcon className="w-4 h-4" /> },
    { href: "/admin", label: "TEACHER LAB", icon: <Shield className="w-4 h-4 text-emerald-400" /> },
  ];

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || newName.trim().length < 2) return;
    setSavingName(true);
    try {
      await updateUsername(newName.trim());
      setNameModalOpen(false);
    } finally {
      setSavingName(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-cyan-500/20 bg-slate-950/85 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between font-mono">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded border border-cyan-500/60 bg-cyan-950/40 flex items-center justify-center text-cyan-400 group-hover:shadow-cyan-glow transition-all">
            <Radio className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-cyan-400 font-bold tracking-widest text-sm sm:text-base cyber-glow">
                ◈ PACKET HUNTER
              </span>
            </div>
            <span className="text-[9px] text-slate-500 tracking-widest uppercase block -mt-1 font-sans">
              CYBER TRAINING LAB
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1.5 lg:gap-2.5">
          {navLinks.map((link) => {
            const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`
                  flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider
                  transition-all duration-200
                  ${
                    isActive
                      ? "text-cyan-300 bg-cyan-950/70 border border-cyan-500/50 shadow-cyan-glow/20"
                      : "text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent"
                  }
                `}
              >
                {link.icon}
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right CTA / Active Student Status (Direct Access, No Login Required) */}
        <div className="hidden md:flex items-center gap-3">
          <div className="flex items-center gap-3">
            <div className="text-right font-sans">
              <div className="text-sm font-bold text-white tracking-wide flex items-center justify-end gap-1.5">
                <span>{profile?.name || "Student"}</span>
                <button
                  type="button"
                  onClick={() => {
                    setNewName(profile?.name || "");
                    setNameModalOpen(true);
                  }}
                  className="text-slate-400 hover:text-cyan-300 transition-colors p-0.5 rounded"
                  title="Click to edit your name"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-xs text-cyan-400 font-mono">
                {profile?.roll_number || "PH-LAB"} •{" "}
                <strong className="text-amber-300">{profile?.total_xp || 0} XP</strong>
              </div>
            </div>

            <button
              onClick={() => {
                setNewName(profile?.name || "");
                setNameModalOpen(true);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-sans text-slate-300 hover:text-white transition-colors flex items-center gap-1.5"
              title="Change your username"
            >
              <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
              <span>Change Name</span>
            </button>
          </div>
        </div>

        {/* Mobile menu button */}
        <div className="flex md:hidden">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded text-slate-400 hover:text-cyan-400 hover:bg-slate-900 border border-slate-800"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-cyan-500/30 bg-slate-950/95 px-4 pt-3 pb-5 space-y-3 font-mono">
          <div className="space-y-1">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`
                    flex items-center gap-2.5 px-3 py-2 rounded text-xs font-semibold uppercase tracking-wider
                    ${
                      isActive
                        ? "text-cyan-400 bg-cyan-950/60 border border-cyan-500/30"
                        : "text-slate-300 hover:text-cyan-300 hover:bg-slate-900"
                    }
                  `}
                >
                  {link.icon}
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-800">
            <div className="flex items-center justify-between px-2 py-1">
              <div>
                <p className="text-sm font-bold text-white uppercase">{profile?.name || "Student"}</p>
                <p className="text-xs text-cyan-400 font-mono">{profile?.total_xp || 0} XP</p>
              </div>
              <button
                onClick={() => {
                  setNewName(profile?.name || "");
                  setNameModalOpen(true);
                  setMobileMenuOpen(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 text-xs font-sans"
              >
                ✏️ Edit Name
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Simple Inline Change Name Modal */}
      {nameModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in font-sans">
          <div className="max-w-sm w-full rounded-2xl bg-slate-900 border border-cyan-500/40 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>✏️ Set Student Name</span>
              </h3>
              <button
                type="button"
                onClick={() => setNameModalOpen(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveName} className="space-y-3.5">
              <div>
                <label className="text-xs text-slate-300 font-bold block mb-1">
                  Enter your Name or Nickname:
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Rahul, Alex, or CyberScout"
                  required
                  autoFocus
                  className="w-full bg-slate-950 text-white text-base px-3.5 py-2.5 rounded-xl border border-cyan-500/40 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Your progress and XP will be saved under this name.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setNameModalOpen(false)}
                  className="px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingName || !newName.trim()}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 flex items-center gap-1.5 transition-colors shadow-md shadow-cyan-500/20"
                >
                  {savingName ? "Saving..." : "Save Name"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
}
