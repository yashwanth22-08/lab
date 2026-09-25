import { NextRequest, NextResponse } from "next/server";
import { PH_ADMIN_COOKIE } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export async function POST(_request: NextRequest) {
  const response = NextResponse.json({
    success: true,
    message: "Admin session revoked.",
  });

  response.cookies.set({
    name: PH_ADMIN_COOKIE,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return response;
}
