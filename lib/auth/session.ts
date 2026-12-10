import { randomUUID } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { UserRole } from "@/lib/types";

export const SESSION_COOKIE = "carequeue_session";
export type SessionUser = {
  id: string; role: UserRole; name: string; phone: string | null; username: string | null;
  hospital_id: string | null; department_id: string | null; language: "en" | "kn"; theme: "light" | "dark";
};
async function secret() {
  if (process.env.SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY) return process.env.SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const folder = path.join(process.cwd(), "data");
  await mkdir(folder, { recursive: true });
  const file = path.join(folder, "session.secret");
  try { return await readFile(file, "utf8"); }
  catch { const value = `${randomUUID()}-${randomUUID()}`; await writeFile(file, value, { flag: "wx" }).catch(() => undefined); return readFile(file, "utf8"); }
}

export async function signSession(user: SessionUser) {
  return new SignJWT({ user }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(new TextEncoder().encode(await secret()));
}

export async function readSession(token?: string | null): Promise<SessionUser | null> {
  if (!token) return null;
  try { const { payload } = await jwtVerify(token, new TextEncoder().encode(await secret())); return payload.user as SessionUser; }
  catch { return null; }
}
