import { NextRequest } from "next/server";
import crypto from "crypto";
import { createClient } from "@/lib/supabase/server";

export const PH_ADMIN_COOKIE = "ph_admin_session";

// Default admin secret fallback (can be overridden via process.env.ADMIN_SECRET in .env.local)
export function getAdminSecret(): string {
  return process.env.ADMIN_SECRET || "packethunter-admin-2026";
}

/**
 * Generate a deterministic hash token based on the admin secret.
 */
export function generateAdminToken(secret: string): string {
  const salt = process.env.ADMIN_SALT || "ph-cyberlab-salt-key-2026";
  return crypto.createHash("sha256").update(`${secret}::${salt}`).digest("hex");
}

/**
 * Verify if a given token matches the current admin secret.
 */
export function verifyAdminToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const expectedToken = generateAdminToken(getAdminSecret());
  return token === expectedToken;
}

/**
 * Verify admin request via cookie, bearer header, or admin secret direct match.
 */
export async function verifyAdminRequest(request: NextRequest): Promise<boolean> {
  const adminSecret = getAdminSecret();
  const expectedToken = generateAdminToken(adminSecret);

  // 1. Check ph_admin_session cookie
  const sessionCookie = request.cookies.get(PH_ADMIN_COOKIE)?.value;
  if (sessionCookie && sessionCookie === expectedToken) {
    return true;
  }

  // 2. Check Authorization Header: Bearer <secret-or-token>
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const bearerVal = authHeader.replace("Bearer ", "").trim();
    if (bearerVal === adminSecret || bearerVal === expectedToken) {
      return true;
    }
  }

  // 3. Check X-Admin-Secret custom header
  const customHeader = request.headers.get("x-admin-secret");
  if (customHeader && customHeader === adminSecret) {
    return true;
  }

  // 4. Check if authenticated user has admin email or role in Supabase
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user?.email) {
      const adminEmails = (process.env.ADMIN_EMAILS || "")
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);

      if (adminEmails.includes(user.email.toLowerCase())) {
        return true;
      }

      // Check user metadata or profile role
      if (user.user_metadata?.role === "admin" || user.app_metadata?.role === "admin") {
        return true;
      }
    }
  } catch (err) {
    // Ignore Supabase auth check errors on serverless
  }

  return false;
}
