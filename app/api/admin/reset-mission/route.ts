import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin/auth";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const MISSION_BADGE_MAP: { [missionId: number]: string } = {
  1: "first-blood",
  2: "filter-master",
  3: "dns-detective",
  4: "tcp-tracker",
  5: "packet-hunter",
};

export async function POST(request: NextRequest) {
  try {
    const isAdmin = await verifyAdminRequest(request);
    if (!isAdmin) {
      return NextResponse.json(
        { success: false, error: "UNAUTHORIZED", message: "Instructor / Admin authorization required." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const playerId = String(body.player_id || "").trim();
    const missionId = Number(body.mission_id);

    if (!playerId || !missionId || missionId < 1 || missionId > 5) {
      return NextResponse.json(
        { success: false, error: "BAD_REQUEST", message: "Valid player ID and mission ID (1-5) required." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // 1. Reset or delete mission progress for this specific mission
    // We set status to UNLOCKED so the student can immediately re-solve it in class,
    // while wiping score, attempts, hints_used, and completed_at.
    await admin
      .from("mission_progress")
      .upsert({
        player_id: playerId,
        mission_id: missionId,
        status: "UNLOCKED",
        score: 0,
        attempts: 0,
        hints_used: 0,
        completed_at: null,
      });

    // 2. Remove the associated badge if it was awarded
    const badgeId = MISSION_BADGE_MAP[missionId];
    if (badgeId) {
      await admin
        .from("player_badges")
        .delete()
        .eq("player_id", playerId)
        .eq("badge_id", badgeId);
    }

    // 3. Recalculate remaining completed missions and XP for this student
    const { data: remainingProgress } = await admin
      .from("mission_progress")
      .select("mission_id, score, status")
      .eq("player_id", playerId)
      .eq("status", "COMPLETED");

    const newTotalXp = (remainingProgress || []).reduce((acc, row) => acc + (row.score || 0), 0);

    // Compute new current mission (first mission 1..5 that is NOT completed)
    const completedSet = new Set((remainingProgress || []).map((r) => r.mission_id));
    let newCurrentMission = 1;
    for (let i = 1; i <= 5; i++) {
      if (!completedSet.has(i)) {
        newCurrentMission = i;
        break;
      }
      newCurrentMission = 5;
    }

    // 4. Update the student's profile
    await admin
      .from("profiles")
      .update({
        total_xp: newTotalXp,
        current_mission: newCurrentMission,
        updated_at: new Date().toISOString(),
      })
      .eq("id", playerId);

    return NextResponse.json({
      success: true,
      message: `Exercise ${missionId} completion has been successfully reset. The student can now re-attempt it in class.`,
      new_xp: newTotalXp,
      new_current_mission: newCurrentMission,
    });
  } catch (err: any) {
    console.error("Reset mission API error:", err);
    return NextResponse.json(
      { success: false, error: "SERVER_ERROR", message: err?.message || "Failed to reset mission progress." },
      { status: 500 }
    );
  }
}
