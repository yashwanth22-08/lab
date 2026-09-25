import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { LeaderboardEntry } from "@/types/database";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const isConfigured = supabaseUrl && !supabaseUrl.includes("placeholder-project");

    if (!isConfigured) {
      return NextResponse.json({
        success: true,
        leaderboard: [],
        message: "Supabase project credentials not configured in .env.local yet.",
      });
    }

    const supabase = createClient();

    // 1. Try querying database view 'leaderboard' if initialized
    const { data: viewData, error: viewError } = await supabase
      .from("leaderboard")
      .select("*")
      .order("rank", { ascending: true })
      .limit(100);

    if (!viewError && viewData) {
      return NextResponse.json({
        success: true,
        leaderboard: viewData as LeaderboardEntry[],
      });
    }

    // 2. Fallback query directly from profiles table with server-side ranking
    // Strictly select ONLY safe public columns: id, name, roll_number, total_xp, current_mission, created_at
    // NEVER select email, passwords, tokens!
    const { data: profiles, error: profileError } = await supabase
      .from("profiles")
      .select("id, name, roll_number, total_xp, current_mission, created_at")
      .order("total_xp", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(100);

    if (profileError) {
      console.error("Leaderboard query error:", profileError);
      return NextResponse.json({
        success: true,
        leaderboard: [],
      });
    }

    // Assign server-calculated ranks
    const leaderboard: LeaderboardEntry[] = (profiles || []).map((p, idx) => ({
      player_id: p.id,
      name: p.name,
      roll_number: p.roll_number,
      total_xp: p.total_xp || 0,
      current_mission: p.current_mission || 1,
      missions_completed: Math.max(0, (p.current_mission || 1) - 1),
      rank: idx + 1,
      created_at: p.created_at,
    }));

    return NextResponse.json({
      success: true,
      leaderboard,
    });
  } catch (err: any) {
    console.error("Leaderboard route exception:", err);
    return NextResponse.json(
      { success: false, error: "GATEWAY_ERROR", message: "Failed to fetch leaderboard standings." },
      { status: 500 }
    );
  }
}
