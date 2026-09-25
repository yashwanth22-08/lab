import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin/auth";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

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

    if (!playerId) {
      return NextResponse.json(
        { success: false, error: "BAD_REQUEST", message: "Valid player ID required." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // 1. Delete all existing mission progress
    await admin.from("mission_progress").delete().eq("player_id", playerId);

    // 2. Initialize fresh starting progress (Mission 1 UNLOCKED, Missions 2-5 LOCKED)
    const initialRows = [
      { player_id: playerId, mission_id: 1, status: "UNLOCKED", score: 0, attempts: 0, hints_used: 0 },
      { player_id: playerId, mission_id: 2, status: "LOCKED", score: 0, attempts: 0, hints_used: 0 },
      { player_id: playerId, mission_id: 3, status: "LOCKED", score: 0, attempts: 0, hints_used: 0 },
      { player_id: playerId, mission_id: 4, status: "LOCKED", score: 0, attempts: 0, hints_used: 0 },
      { player_id: playerId, mission_id: 5, status: "LOCKED", score: 0, attempts: 0, hints_used: 0 },
    ];
    await admin.from("mission_progress").insert(initialRows);

    // 3. Clear all badges for this student
    await admin.from("player_badges").delete().eq("player_id", playerId);

    // 4. Reset profile XP and current mission
    await admin
      .from("profiles")
      .update({
        total_xp: 0,
        current_mission: 1,
        updated_at: new Date().toISOString(),
      })
      .eq("id", playerId);

    return NextResponse.json({
      success: true,
      message: "Student has been completely reset back to Exercise 1 with 0 XP.",
    });
  } catch (err: any) {
    console.error("Reset all API error:", err);
    return NextResponse.json(
      { success: false, error: "SERVER_ERROR", message: err?.message || "Failed to reset student progress." },
      { status: 500 }
    );
  }
}
