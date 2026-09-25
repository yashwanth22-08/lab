import { NextRequest, NextResponse } from "next/server";
import {
  getAdminSecret,
  generateAdminToken,
  verifyAdminRequest,
  PH_ADMIN_COOKIE,
} from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const secret = String(body.secret || "").trim();

    const currentAdminSecret = getAdminSecret();

    if (!secret || secret !== currentAdminSecret) {
      return NextResponse.json(
        { success: false, error: "INVALID_KEY", message: "Invalid administrator clearance key." },
        { status: 401 }
      );
    }

    const token = generateAdminToken(secret);

    const response = NextResponse.json({
      success: true,
      message: "Administrator clearance granted.",
    });

    // Set HttpOnly cookie for admin session (valid for 24 hours)
    response.cookies.set({
      name: PH_ADMIN_COOKIE,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24, // 24 hours
    });

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: "SERVER_ERROR", message: err?.message || "Internal error." },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const isAdmin = await verifyAdminRequest(request);
  return NextResponse.json({
    authenticated: isAdmin,
  });
}
