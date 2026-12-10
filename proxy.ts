import { NextResponse, type NextRequest } from "next/server";
import { readSession, SESSION_COOKIE } from "@/lib/auth/session";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const user = await readSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.redirect(new URL("/login?error=login", request.url));
  const role = user.role;
  const allowed = pathname.startsWith("/admin") ? role === "admin"
    : pathname.startsWith("/staff") ? role === "staff" || role === "admin"
      : pathname === "/display" ? role === "staff" || role === "admin"
        : role === "patient";
  if (!allowed) return NextResponse.redirect(new URL("/login?error=role", request.url));
  return NextResponse.next();
}

export const config = { matcher: ["/", "/staff/:path*", "/admin/:path*", "/book/:path*", "/track/:path*", "/hospital/:path*", "/display"] };
