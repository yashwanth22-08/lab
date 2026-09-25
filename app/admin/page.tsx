"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { CyberButton } from "@/components/ui/CyberButton";
import { CyberInput } from "@/components/ui/CyberInput";
import { TerminalPanel } from "@/components/ui/TerminalPanel";
import {
  ShieldCheck,
  Key,
  Users,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Trash2,
  Search,
  RefreshCw,
  LogOut,
  GraduationCap,
  Sparkles,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Info,
  Clock,
  Award,
} from "lucide-react";

interface StudentMission {
  id: number;
  title: string;
  topic: string;
  xp_reward: number;
  status: "LOCKED" | "UNLOCKED" | "IN_PROGRESS" | "COMPLETED";
  score: number;
  attempts: number;
  hints_used: number;
  completed_at: string | null;
}

interface Student {
  id: string;
  name: string;
  roll_number: string;
  total_xp: number;
  current_mission: number;
  completed_count: number;
  created_at: string;
  missions: { [id: number]: StudentMission };
  badges: string[];
}

interface AdminStats {
  totalStudents: number;
  completedAllCount: number;
  totalCompletions: number;
  avgXp: number;
}

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [accessKey, setAccessKey] = useState("");
  const [keyError, setKeyError] = useState("");
  const [checkingKey, setCheckingKey] = useState(false);

  // Student data & stats
  const [students, setStudents] = useState<Student[]>([]);
  const [stats, setStats] = useState<AdminStats>({
    totalStudents: 0,
    completedAllCount: 0,
    totalCompletions: 0,
    avgXp: 0,
  });
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | "COMPLETED_ALL" | "IN_PROGRESS" | "NOT_STARTED">("ALL");
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);

  // Modal confirmation states
  const [resetModal, setResetModal] = useState<{
    open: boolean;
    type: "SINGLE_MISSION" | "ALL_MISSIONS";
    student: Student | null;
    missionId?: number;
    missionTitle?: string;
  }>({
    open: false,
    type: "SINGLE_MISSION",
    student: null,
  });
  const [actionLoading, setActionLoading] = useState(false);
  const [notification, setNotification] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Auto-dismiss notification toast
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 6000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Check existing admin session
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch("/api/admin/verify");
        const data = await res.json();
        if (data.authenticated) {
          setAuthenticated(true);
          loadStudents();
        } else {
          setAuthenticated(false);
        }
      } catch (err) {
        setAuthenticated(false);
      }
    }
    checkAuth();
  }, []);

  // Fetch all students
  const loadStudents = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (data.success) {
        setStudents(data.students || []);
        if (data.stats) {
          setStats(data.stats);
        }
      }
    } catch (err) {
      console.error("Failed to load students:", err);
    } finally {
      setLoading(false);
    }
  };

  // Handle Passcode Submission
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessKey.trim()) {
      setKeyError("Please enter the instructor access key.");
      return;
    }
    setCheckingKey(true);
    setKeyError("");
    try {
      const res = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret: accessKey.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAuthenticated(true);
        loadStudents();
      } else {
        setKeyError(data.message || "Invalid instructor access key. Default is: packethunter-admin-2026");
      }
    } catch (err) {
      setKeyError("Network error while verifying clearance key.");
    } finally {
      setCheckingKey(false);
    }
  };

  // Handle Instructor Logout
  const handleLogout = async () => {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      setAuthenticated(false);
      setStudents([]);
    }
  };

  // Trigger Single Mission Reset
  const handleResetSingleMission = async () => {
    if (!resetModal.student || !resetModal.missionId) return;
    setActionLoading(true);
    try {
      const res = await fetch("/api/admin/reset-mission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          player_id: resetModal.student.id,
          mission_id: resetModal.missionId,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotification({
          text: `Success: Reset Exercise ${resetModal.missionId} for ${resetModal.student.name} (${resetModal.student.roll_number}). The student can now re-attempt it.`,
          type: "success",
        });
        setResetModal({ open: false, type: "SINGLE_MISSION", student: null });
        await loadStudents();
      } else {
        setNotification({ text: data.message || "Failed to reset mission progress.", type: "error" });
      }
    } catch (err: any) {
      setNotification({ text: "Network error occurred while resetting mission.", type: "error" });
    } finally {
      setActionLoading(false);
    }
  };

  // Trigger Full Lab Reset for Student
  const handleResetAllMissions = async () => {
    if (!resetModal.student) return;
    setActionLoading(true);
    try {
      const res = await fetch("/api/admin/reset-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player_id: resetModal.student.id }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotification({
          text: `Success: Reset all exercises for ${resetModal.student.name} (${resetModal.student.roll_number}). Student is back to Exercise 1.`,
          type: "success",
        });
        setResetModal({ open: false, type: "ALL_MISSIONS", student: null });
        await loadStudents();
      } else {
        setNotification({ text: data.message || "Failed to reset student progress.", type: "error" });
      }
    } catch (err: any) {
      setNotification({ text: "Network error occurred during lab reset.", type: "error" });
    } finally {
      setActionLoading(false);
    }
  };

  // Filter & Search Students
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchesSearch =
        searchQuery === "" ||
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.roll_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.id.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (filterType === "COMPLETED_ALL") return s.completed_count >= 5;
      if (filterType === "IN_PROGRESS") return s.completed_count > 0 && s.completed_count < 5;
      if (filterType === "NOT_STARTED") return s.completed_count === 0;
      return true;
    });
  }, [students, searchQuery, filterType]);

  // Loading Session State
  if (authenticated === null) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center font-mono text-cyan-400 text-sm">
        <RefreshCw className="w-5 h-5 animate-spin mr-2" />
        Checking instructor clearance credentials...
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: INSTRUCTOR ACCESS PASSCODE PROMPT
  // =========================================================================
  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 font-mono">
        <div className="text-center mb-8">
          <div className="inline-flex p-3 rounded-full bg-cyan-950/60 border border-cyan-500/40 text-cyan-400 mb-3 shadow-cyan-glow/20">
            <GraduationCap className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-wider uppercase">
            Instructor Lab Portal
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-sans">
            Teacher & Lab Administrator Dashboard for managing student progress and resetting exercises.
          </p>
        </div>

        <TerminalPanel title="AUTHENTICATION REQUIRED" variant="cyan">
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="p-3 rounded bg-cyan-950/30 border border-cyan-500/20 text-xs text-cyan-300 font-sans flex items-start gap-2">
              <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <span>
                Enter the instructor key to access the lab management control panel. Default key:{" "}
                <code className="bg-slate-900 px-1 py-0.5 rounded text-cyan-300 font-mono">
                  packethunter-admin-2026
                </code>
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Instructor Access Key
              </label>
              <CyberInput
                type="password"
                placeholder="Enter instructor passcode..."
                value={accessKey}
                onChange={(e) => setAccessKey(e.target.value)}
                leftIcon={<Key className="w-4 h-4 text-slate-500" />}
                autoFocus
              />
              {keyError && (
                <p className="text-xs text-rose-400 mt-1.5 font-sans flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  {keyError}
                </p>
              )}
            </div>

            <CyberButton
              type="submit"
              variant="cyan"
              className="w-full"
              loading={checkingKey}
              leftIcon={<ShieldCheck className="w-4 h-4" />}
            >
              UNLOCK INSTRUCTOR PANEL
            </CyberButton>

            <div className="text-center pt-2">
              <Link href="/missions" className="text-xs text-slate-400 hover:text-cyan-400 underline transition-colors">
                ← Return to Student Mission Hub
              </Link>
            </div>
          </form>
        </TerminalPanel>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: TEACHER / INSTRUCTOR MANAGEMENT DASHBOARD
  // =========================================================================
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 font-mono space-y-6">
      {/* Top Banner / Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 text-xs text-emerald-400 font-semibold mb-1">
            <GraduationCap className="w-4 h-4 text-emerald-400" />
            <span className="tracking-wider">INSTRUCTOR & TEACHER DASHBOARD // CLASSROOM OVERWATCH</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-wide">
            Student Progress & Lab Management
          </h1>
          <p className="text-xs text-slate-400 font-sans mt-0.5">
            View student completion status, inspect lab answers, and delete or reset exercise progress for classroom re-tests.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <CyberButton
            onClick={loadStudents}
            variant="outline"
            size="sm"
            loading={loading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            REFRESH STUDENTS
          </CyberButton>

          <CyberButton
            onClick={handleLogout}
            variant="outline"
            size="sm"
            leftIcon={<LogOut className="w-3.5 h-3.5 text-rose-400" />}
          >
            LOCK PANEL
          </CyberButton>

          <Link href="/missions">
            <CyberButton variant="cyan" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
              MISSION HUB
            </CyberButton>
          </Link>
        </div>
      </div>

      {/* Real-time Notification Banner */}
      {notification && (
        <div
          className={`p-3.5 rounded-lg border text-xs font-sans flex items-center justify-between transition-all ${
            notification.type === "success"
              ? "bg-emerald-950/60 border-emerald-500/50 text-emerald-200"
              : "bg-rose-950/60 border-rose-500/50 text-rose-200"
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{notification.text}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-slate-400 hover:text-white px-2 py-0.5 text-xs font-mono"
          >
            DISMISS
          </button>
        </div>
      )}

      {/* Classroom Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg bg-slate-900/60 border border-slate-800 flex items-center gap-3.5">
          <div className="p-2.5 rounded bg-cyan-950/50 border border-cyan-500/30 text-cyan-400">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-sans uppercase">Total Students</div>
            <div className="text-xl font-bold text-white">{stats.totalStudents} Registered</div>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-slate-900/60 border border-slate-800 flex items-center gap-3.5">
          <div className="p-2.5 rounded bg-emerald-950/50 border border-emerald-500/30 text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-sans uppercase">Completed All 5</div>
            <div className="text-xl font-bold text-emerald-400">{stats.completedAllCount} Students</div>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-slate-900/60 border border-slate-800 flex items-center gap-3.5">
          <div className="p-2.5 rounded bg-amber-950/50 border border-amber-500/30 text-amber-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-sans uppercase">Total Completions</div>
            <div className="text-xl font-bold text-amber-300">{stats.totalCompletions} Cleared</div>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-slate-900/60 border border-slate-800 flex items-center gap-3.5">
          <div className="p-2.5 rounded bg-purple-950/50 border border-purple-500/30 text-purple-400">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-sans uppercase">Average Score</div>
            <div className="text-xl font-bold text-purple-300">{stats.avgXp} XP</div>
          </div>
        </div>
      </div>

      {/* Classroom Guide for Beginners / Teachers */}
      <div className="p-4 rounded-lg bg-cyan-950/20 border border-cyan-500/30 font-sans text-xs text-slate-300 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-cyan-300">Classroom Teaching Tip: </span>
            When a student makes a mistake or wants to practice Wireshark again, click{" "}
            <span className="text-white font-mono bg-slate-900 px-1 py-0.5 rounded">Inspect & Reset</span> on their row,
            then click <span className="text-rose-300 font-mono bg-rose-950/50 px-1 py-0.5 rounded">Delete Completion</span>.
            This resets the exercise so they can re-enter their answer and earn score again!
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-950/60 p-3.5 rounded-lg border border-slate-800">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search student by Name or Roll Number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
          <button
            onClick={() => setFilterType("ALL")}
            className={`px-3 py-1 rounded transition-colors ${
              filterType === "ALL"
                ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            All Students ({students.length})
          </button>
          <button
            onClick={() => setFilterType("COMPLETED_ALL")}
            className={`px-3 py-1 rounded transition-colors ${
              filterType === "COMPLETED_ALL"
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Completed All (5/5)
          </button>
          <button
            onClick={() => setFilterType("IN_PROGRESS")}
            className={`px-3 py-1 rounded transition-colors ${
              filterType === "IN_PROGRESS"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            In Progress
          </button>
          <button
            onClick={() => setFilterType("NOT_STARTED")}
            className={`px-3 py-1 rounded transition-colors ${
              filterType === "NOT_STARTED"
                ? "bg-slate-700/40 text-slate-300 border border-slate-600"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Not Started
          </button>
        </div>
      </div>

      {/* Student List */}
      <div className="space-y-3">
        {filteredStudents.length === 0 ? (
          <div className="p-8 rounded-lg bg-slate-950/40 border border-slate-800 text-center text-xs text-slate-400 font-sans">
            No students found matching current search or filter.
          </div>
        ) : (
          filteredStudents.map((student) => {
            const isExpanded = expandedStudentId === student.id;

            return (
              <div
                key={student.id}
                className="rounded-lg bg-slate-900/50 border border-slate-800 hover:border-slate-700 transition-all overflow-hidden"
              >
                {/* Main Student Header Row */}
                <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-cyan-400 font-bold shrink-0">
                      {student.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white tracking-wide">{student.name}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-mono">
                          {student.roll_number}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 font-sans mt-0.5 flex items-center gap-2">
                        <span>Total Score: <strong className="text-emerald-400 font-mono">{student.total_xp} XP</strong></span>
                        <span>•</span>
                        <span>Progress: <strong className="text-cyan-400 font-mono">{student.completed_count} / 5 Finished</strong></span>
                      </div>
                    </div>
                  </div>

                  {/* Visual Mission Pills (1 to 5) */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[1, 2, 3, 4, 5].map((mNum) => {
                      const mData = student.missions[mNum];
                      const isComp = mData?.status === "COMPLETED";
                      const isUnlk = mData?.status === "UNLOCKED" || mNum === 1;

                      return (
                        <div
                          key={mNum}
                          title={`Exercise ${mNum}: ${isComp ? "Completed" : isUnlk ? "Unlocked / In Progress" : "Locked"}`}
                          className={`px-2.5 py-1 rounded text-[11px] font-mono flex items-center gap-1 border ${
                            isComp
                              ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-300"
                              : isUnlk
                              ? "bg-cyan-950/40 border-cyan-500/30 text-cyan-300"
                              : "bg-slate-950/60 border-slate-800 text-slate-600"
                          }`}
                        >
                          {isComp ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                          ) : (
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                          )}
                          <span>Ex {mNum}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 self-end lg:self-center">
                    <button
                      onClick={() => setExpandedStudentId(isExpanded ? null : student.id)}
                      className="px-3 py-1.5 rounded text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5 transition-colors border border-slate-700"
                    >
                      <span>{isExpanded ? "Hide Exercises" : "Inspect & Reset"}</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      onClick={() =>
                        setResetModal({
                          open: true,
                          type: "ALL_MISSIONS",
                          student,
                        })
                      }
                      title="Wipe all completion progress and reset student to Exercise 1"
                      className="px-2.5 py-1.5 rounded text-xs font-semibold bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-500/30 flex items-center gap-1 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Reset All</span>
                    </button>
                  </div>
                </div>

                {/* Expanded Details Drawer */}
                {isExpanded && (
                  <div className="p-4 bg-slate-950/80 border-t border-slate-800 space-y-3 font-sans">
                    <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800/80 pb-2">
                      <span className="font-semibold text-slate-300 uppercase tracking-wider font-mono">
                        Exercise Breakdown for {student.name}
                      </span>
                      <span className="font-mono text-cyan-400 text-[11px]">
                        ID: {student.id}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                      {[1, 2, 3, 4, 5].map((mNum) => {
                        const mData = student.missions[mNum];
                        const isComp = mData?.status === "COMPLETED";

                        return (
                          <div
                            key={mNum}
                            className={`p-3.5 rounded-md border flex flex-col justify-between gap-3 ${
                              isComp
                                ? "bg-emerald-950/20 border-emerald-500/30 text-slate-200"
                                : "bg-slate-900/40 border-slate-800 text-slate-400"
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="font-mono text-xs font-bold text-white">
                                  Exercise {mNum}
                                </span>
                                <span
                                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                                    isComp
                                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                      : "bg-slate-800 text-slate-400"
                                  }`}
                                >
                                  {isComp ? "COMPLETED" : "NOT COMPLETED"}
                                </span>
                              </div>

                              <div className="text-xs text-slate-300 font-medium">{mData.title}</div>
                              <div className="text-[11px] text-slate-400 mt-0.5">{mData.topic}</div>

                              <div className="mt-2 text-[11px] text-slate-400 space-y-0.5 font-mono">
                                <div>Earned XP: <span className="text-white font-bold">{mData.score} XP</span></div>
                                <div>Attempts Made: <span className="text-white font-bold">{mData.attempts}</span></div>
                                {mData.completed_at && (
                                  <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1">
                                    <Clock className="w-3 h-3 text-slate-500" />
                                    <span>{new Date(mData.completed_at).toLocaleString()}</span>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Reset Exercise Button */}
                            <div className="pt-2 border-t border-slate-800/80">
                              {isComp ? (
                                <button
                                  onClick={() =>
                                    setResetModal({
                                      open: true,
                                      type: "SINGLE_MISSION",
                                      student,
                                      missionId: mNum,
                                      missionTitle: mData.title,
                                    })
                                  }
                                  className="w-full py-1.5 px-2 rounded text-xs font-mono font-semibold bg-rose-950/50 hover:bg-rose-900/70 text-rose-200 border border-rose-500/40 flex items-center justify-center gap-1.5 transition-colors"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>Delete Completion (Allow Retry)</span>
                                </button>
                              ) : (
                                <div className="text-[11px] text-slate-500 text-center font-mono py-1">
                                  Not completed yet
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* =========================================================================
          CONFIRMATION MODAL (TEACHER-FRIENDLY & SAFE)
          ========================================================================= */}
      {resetModal.open && resetModal.student && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm font-sans animate-in fade-in duration-150">
          <div className="max-w-md w-full rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-full bg-rose-950/60 border border-rose-500/40 text-rose-400 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  {resetModal.type === "SINGLE_MISSION"
                    ? `Reset Exercise ${resetModal.missionId} Completion?`
                    : `Reset All Exercises for ${resetModal.student.name}?`}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Student: <strong className="text-slate-200">{resetModal.student.name}</strong> ({resetModal.student.roll_number})
                </p>
              </div>
            </div>

            <div className="p-3 rounded bg-slate-950/60 border border-slate-800 text-xs text-slate-300 space-y-1.5">
              <div className="font-semibold text-amber-300 flex items-center gap-1">
                <Info className="w-3.5 h-3.5" />
                <span>What happens next:</span>
              </div>
              {resetModal.type === "SINGLE_MISSION" ? (
                <ul className="list-disc pl-4 space-y-1 text-slate-300">
                  <li>Completion progress for <strong>Exercise {resetModal.missionId}</strong> will be deleted.</li>
                  <li>The earned XP for this exercise will be deducted from their total.</li>
                  <li>The student will be able to reopen the exercise and submit fresh answers in class.</li>
                </ul>
              ) : (
                <ul className="list-disc pl-4 space-y-1 text-slate-300">
                  <li>All 5 exercises will be reset back to the start.</li>
                  <li>Student's Total XP will reset to 0.</li>
                  <li>All earned badges will be cleared.</li>
                </ul>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setResetModal({ open: false, type: "SINGLE_MISSION", student: null })}
                className="px-4 py-2 rounded text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={actionLoading}
                onClick={
                  resetModal.type === "SINGLE_MISSION"
                    ? handleResetSingleMission
                    : handleResetAllMissions
                }
                className="px-4 py-2 rounded text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white flex items-center gap-1.5 transition-colors shadow-lg shadow-rose-900/30"
              >
                {actionLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {resetModal.type === "SINGLE_MISSION"
                    ? "Yes, Delete Completion"
                    : "Yes, Reset All Progress"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
