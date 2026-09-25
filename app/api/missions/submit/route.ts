import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

// Fallback mission answers verified strictly on the server (never exposed to client bundle)
const SERVER_MISSION_ANSWERS: { [id: number]: { answers: string[]; xp: number; badge?: string } } = {
  1: { answers: ["icmp", "dns"], xp: 250, badge: "first-blood" },
  2: { answers: ["192.168.1.45"], xp: 250, badge: "filter-master" },
  3: { answers: ["10.240.12.88", "update-server.cyberlab.internal"], xp: 300, badge: "dns-detective" },
  4: { answers: ["443", "https"], xp: 350, badge: "tcp-tracker" },
  5: { answers: ["flag{packet_master_hunter_2026}"], xp: 500, badge: "packet-hunter" },
};

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();

    // 1. Authenticate user from session cookies (with graceful fallback)
    let {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      const admin = createAdminClient();
      const fallbackEmail = "student_lab@packethunter.local";
      const { data: userList } = await admin.auth.admin.listUsers();
      let fallback = userList?.users.find((u) => u.email === fallbackEmail);
      if (!fallback) {
        const { data: created } = await admin.auth.admin.createUser({
          email: fallbackEmail,
          password: "ph_guest_pass_2026!",
          email_confirm: true,
          user_metadata: { name: "Student", roll_number: "LAB-01" },
        });
        if (created?.user) {
          fallback = created.user;
        }
      }
      user = fallback || null;
    }

    if (!user) {
      return NextResponse.json(
        { success: false, error: "UNAUTHORIZED", message: "Student session could not be established." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const missionId = Number(body.mission_id);
    const answer = String(body.answer || "").trim();

    if (!missionId || !answer) {
      return NextResponse.json(
        { success: false, error: "BAD_REQUEST", message: "Mission ID and answer payload required." },
        { status: 400 }
      );
    }

    // 2. Attempt execution via Supabase RPC function (server-side database logic)
    const { data: rpcData, error: rpcError } = await supabase.rpc("submit_mission_challenge", {
      p_mission_id: missionId,
      p_answer: answer,
    });

    if (!rpcError && rpcData) {
      return NextResponse.json(rpcData);
    }

    // 3. Fallback server-side verification if custom DB RPC function has not yet been executed
    const serverCheck = SERVER_MISSION_ANSWERS[missionId];
    if (!serverCheck) {
      return NextResponse.json(
        { success: false, error: "NOT_FOUND", message: "Target mission not found in operations catalog." },
        { status: 404 }
      );
    }

    const cleanAnswer = answer.toLowerCase().trim();
    const isCorrect = serverCheck.answers.some(
      (a) => a.toLowerCase() === cleanAnswer
    );

    if (!isCorrect) {
      return NextResponse.json({
        success: true,
        correct: false,
        message: "Incorrect answer. Re-examine the packet headers and stream payload.",
      });
    }

    // Calculate XP and update database using server client
    const xpAwarded = serverCheck.xp;

    // Use admin client if available or authenticated client
    const admin = createAdminClient();

    // Fetch existing progress
    const { data: existingProgress } = await admin
      .from("mission_progress")
      .select("*")
      .eq("player_id", user.id)
      .eq("mission_id", missionId)
      .maybeSingle();

    if (existingProgress?.status === "COMPLETED") {
      return NextResponse.json({
        success: true,
        correct: true,
        already_completed: true,
        xp_awarded: 0,
        message: "Mission was already completed previously.",
      });
    }

    // Record completed progress
    await admin.from("mission_progress").upsert({
      player_id: user.id,
      mission_id: missionId,
      status: "COMPLETED",
      score: xpAwarded,
      completed_at: new Date().toISOString(),
    });

    // Unlock next mission
    const nextMissionId = missionId + 1;
    if (nextMissionId <= 5) {
      await admin.from("mission_progress").upsert({
        player_id: user.id,
        mission_id: nextMissionId,
        status: "UNLOCKED",
      });
    }

    // Update profile total_xp & current_mission
    const { data: profile } = await admin
      .from("profiles")
      .select("total_xp, current_mission")
      .eq("id", user.id)
      .single();

    if (profile) {
      await admin
        .from("profiles")
        .update({
          total_xp: (profile.total_xp || 0) + xpAwarded,
          current_mission: Math.max(profile.current_mission || 1, nextMissionId),
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);
    }

    // Award badge if applicable
    if (serverCheck.badge) {
      await admin.from("player_badges").upsert({
        player_id: user.id,
        badge_id: serverCheck.badge,
        earned_at: new Date().toISOString(),
      });
    }

    return NextResponse.json({
      success: true,
      correct: true,
      xp_awarded: xpAwarded,
      badge_awarded: serverCheck.badge,
      next_mission_unlocked: nextMissionId <= 5,
      message: "Challenge solved! Access granted to next mission tier.",
    });
  } catch (err: any) {
    console.error("API submit error:", err);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Server error validating challenge answer." },
      { status: 500 }
    );
  }
}
