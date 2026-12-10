import { NextRequest, NextResponse } from "next/server";
import { authenticateLocal } from "@/lib/auth/local-users";
import { signSession, SESSION_COOKIE } from "@/lib/auth/session";
import type { UserRole } from "@/lib/types";

export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const role = body.role as UserRole;
    if (!["patient", "staff", "admin"].includes(role)) return NextResponse.json({ error: "Choose a valid role." }, { status: 400 });
    const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    const typedName = typeof body.name === "string" ? body.name.trim() : "";
    const name = role === "patient" ? typedName : typedName || username;
    const phone = typeof body.phone === "string" ? body.phone.replace(/\D/g, "") : "";
    const otp = String(body.otp ?? "");
    const password = typeof body.password === "string" ? body.password : "";
    if (role === "patient") {
      if (otp !== "1234") return NextResponse.json({ error: "Wrong OTP. Demo OTP is 1234" }, { status: 401 });
      if (!/^\d{10}$/.test(phone)) return NextResponse.json({ error: "Enter a valid 10-digit phone number" }, { status: 400 });
      if (!name) return NextResponse.json({ error: "Name is required" }, { status: 400 });
    } else if (!username || !password) return NextResponse.json({ error: "Enter both username and password." }, { status: 400 });

    const { user } = await authenticateLocal({ role, name, phone, username, password });
    const response = NextResponse.json({ ok: true, user });
    response.cookies.set(SESSION_COOKIE, await signSession(user), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 7 * 86400 });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[api/auth/login] Login failed:", error);
    return NextResponse.json({ error: message || "Login failed." }, { status: message === "Incorrect password" ? 401 : 500 });
  }
}
