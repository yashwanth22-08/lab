import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const rawUsername = String(body.username || "").trim();
    const rawRoll = String(body.roll_number || "").trim();

    if (!rawUsername || rawUsername.length < 2) {
      return NextResponse.json(
        { success: false, error: "INVALID_USERNAME", message: "Please enter a valid username (at least 2 characters)." },
        { status: 400 }
      );
    }

    // Sanitize username to alphanumeric identifier for synthetic local email
    const safeHandle = rawUsername.toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 30);
    const syntheticEmail = `${safeHandle}_cyberlab@packethunter.local`;
    const syntheticPassword = `ph_pass_${safeHandle}_lab2026!`;

    const admin = createAdminClient();

    // 1. Check if user already exists in auth.users by searching email
    const { data: userList, error: listError } = await admin.auth.admin.listUsers();
    
    let existingUser = null;
    if (!listError && userList?.users) {
      existingUser = userList.users.find(
        (u) => u.email?.toLowerCase() === syntheticEmail.toLowerCase()
      );
    }

    if (!existingUser) {
      // 2. Create fresh user with email_confirm: true (AUTO-CONFIRMED, ZERO EMAIL SENT)
      const rollNumber = rawRoll || `PH-${safeHandle.toUpperCase().slice(0, 6)}-${Math.floor(100 + Math.random() * 900)}`;

      const { data: newUser, error: createError } = await admin.auth.admin.createUser({
        email: syntheticEmail,
        password: syntheticPassword,
        email_confirm: true, // No email verification needed!
        user_metadata: {
          name: rawUsername,
          roll_number: rollNumber,
        },
      });

      if (createError) {
        console.error("Error creating username-only student:", createError);
        return NextResponse.json(
          { success: false, error: "CREATE_FAILED", message: createError.message || "Failed to create student account." },
          { status: 500 }
        );
      }

      existingUser = newUser.user;
    }

    return NextResponse.json({
      success: true,
      message: `Welcome, ${rawUsername}!`,
      credentials: {
        email: syntheticEmail,
        password: syntheticPassword,
        name: rawUsername,
      },
    });
  } catch (err: any) {
    console.error("Username auth error:", err);
    return NextResponse.json(
      { success: false, error: "SERVER_ERROR", message: err?.message || "Internal error during username sign-in." },
      { status: 500 }
    );
  }
}
