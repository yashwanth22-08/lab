import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin/auth";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const isAdmin = await verifyAdminRequest(request);
    if (!isAdmin) {
      return NextResponse.json(
        { success: false, error: "UNAUTHORIZED", message: "Instructor / Admin authorization required." },
        { status: 401 }
      );
    }

    const admin = createAdminClient();

    // 1. Fetch all student profiles
    const { data: profiles, error: profilesError } = await admin
      .from("profiles")
      .select("*")
      .order("total_xp", { ascending: false });

    if (profilesError) {
      throw profilesError;
    }

    // 2. Fetch all mission progress entries
    const { data: progressList, error: progressError } = await admin
      .from("mission_progress")
      .select("*");

    if (progressError) {
      throw progressError;
    }

    // 3. Fetch all earned badges
    const { data: badgesList, error: badgesError } = await admin
      .from("player_badges")
      .select("*");

    if (badgesError) {
      throw badgesError;
    }

    // Canonical mission catalog for display
    const canonicalMissions = [
      { id: 1, title: "Exercise 1: Packet Radar", topic: "Wireshark Basics & Protocols", xp: 250 },
      { id: 2, title: "Exercise 2: Protocol Hunt", topic: "Display Filters (ICMP Ping)", xp: 250 },
      { id: 3, title: "Exercise 3: DNS Detective", topic: "Domain Lookups & IP Resolution", xp: 300 },
      { id: 4, title: "Exercise 4: TCP Tracker", topic: "3-Way Handshake & Port Analysis", xp: 350 },
      { id: 5, title: "Exercise 5: Suspicious Packet", topic: "Network Threat Hunting & Flags", xp: 500 },
    ];

    // Combine into rich student dossiers
    const students = (profiles || []).map((p) => {
      const userProgress = (progressList || []).filter((prog) => prog.player_id === p.id);
      const userBadges = (badgesList || [])
        .filter((b) => b.player_id === p.id)
        .map((b) => b.badge_id);

      const missionsMap: { [missionId: number]: any } = {};

      canonicalMissions.forEach((m) => {
        const prog = userProgress.find((up) => up.mission_id === m.id);
        missionsMap[m.id] = {
          id: m.id,
          title: m.title,
          topic: m.topic,
          xp_reward: m.xp,
          status: prog?.status || (m.id === 1 ? "UNLOCKED" : (p.current_mission >= m.id ? "UNLOCKED" : "LOCKED")),
          score: prog?.score || 0,
          attempts: prog?.attempts || 0,
          hints_used: prog?.hints_used || 0,
          completed_at: prog?.completed_at || null,
        };
      });

      const completedMissionsCount = Object.values(missionsMap).filter(
        (m: any) => m.status === "COMPLETED"
      ).length;

      return {
        id: p.id,
        name: p.name || "Student Operative",
        roll_number: p.roll_number || "N/A",
        total_xp: p.total_xp || 0,
        current_mission: p.current_mission || 1,
        completed_count: completedMissionsCount,
        created_at: p.created_at,
        missions: missionsMap,
        badges: userBadges,
      };
    });

    // Summary statistics for teacher
    const totalStudents = students.length;
    const completedAllCount = students.filter((s) => s.completed_count >= 5).length;
    const totalCompletions = students.reduce((acc, s) => acc + s.completed_count, 0);
    const avgXp = totalStudents > 0 ? Math.round(students.reduce((acc, s) => acc + s.total_xp, 0) / totalStudents) : 0;

    return NextResponse.json({
      success: true,
      students,
      stats: {
        totalStudents,
        completedAllCount,
        totalCompletions,
        avgXp,
      },
    });
  } catch (err: any) {
    console.error("Admin users API error:", err);
    return NextResponse.json(
      { success: false, error: "SERVER_ERROR", message: err?.message || "Failed to load student dossiers." },
      { status: 500 }
    );
  }
}
