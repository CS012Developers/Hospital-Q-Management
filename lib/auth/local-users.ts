import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import type { UserRole } from "@/lib/types";
import type { SessionUser } from "./session";

type LocalUser = SessionUser & { password_hash: string; created_at: string; active?: boolean };
const file = () => path.join(process.cwd(), "data", "users.json");
let writes = Promise.resolve();
async function load(): Promise<LocalUser[]> {
  try { return JSON.parse(await readFile(file(), "utf8")) as LocalUser[]; }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return []; throw error; }
}
async function save(users: LocalUser[]) {
  const target = file(); await mkdir(path.dirname(target), { recursive: true });
  const temporary = `${target}.${randomUUID()}.tmp`; await writeFile(temporary, JSON.stringify(users, null, 2), "utf8"); await rename(temporary, target);
}
export async function authenticateLocal(input: { role: UserRole; name: string; phone: string; username: string; password: string }) {
  let result!: { user: SessionUser; created: boolean };
  writes = writes.catch(() => undefined).then(async () => {
    const users = await load();
    const found = users.find((user) => user.role === input.role && (input.role === "patient" ? user.phone === input.phone : user.username?.toLowerCase() === input.username));
    if (found) {
      if (found.active === false) throw new Error("This account is inactive.");
      if (input.role !== "patient" && !(await bcrypt.compare(input.password, found.password_hash))) throw new Error("Incorrect password");
      if (input.role === "patient" && found.name !== input.name) found.name = input.name;
      result = { user: publicUser(found), created: false }; await save(users); return;
    }
    const password_hash = input.role === "patient" ? "" : await bcrypt.hash(input.password, 12);
    const user: LocalUser = { id: randomUUID(), role: input.role, name: input.name, phone: input.role === "patient" ? input.phone : null, username: input.role === "patient" ? null : input.username, hospital_id: null, department_id: null, language: "en", theme: "light", password_hash, created_at: new Date().toISOString() };
    users.push(user); await save(users); result = { user: publicUser(user), created: true };
  });
  await writes; return result;
}
function publicUser(user: LocalUser): SessionUser { const { password_hash: _hash, created_at: _created, ...safe } = user; return safe; }

export type LocalStaffAccount = { id: string; name: string; username: string; hospital_id: string | null; department_id: string | null; hospitalSlug: string; departmentCode: string; active: boolean };
export async function listLocalStaff(): Promise<LocalStaffAccount[]> {
  return (await load()).filter((user) => user.role === "staff").map((user) => ({
    id: user.id, name: user.name, username: user.username ?? "", hospital_id: user.hospital_id,
    department_id: user.department_id, hospitalSlug: user.hospital_id ?? "victoria",
    departmentCode: user.department_id ?? "GM", active: user.active !== false,
  }));
}
export async function saveLocalStaff(input: { id?: string; name: string; username: string; password?: string; hospitalSlug: string; departmentCode: string }): Promise<string> {
  let id = input.id ?? "";
  writes = writes.catch(() => undefined).then(async () => {
    const users = await load();
    const existing = id ? users.find((user) => user.id === id && user.role === "staff") : undefined;
    if (id && !existing) throw new Error("Staff account not found.");
    if (users.some((user) => user.role === "staff" && user.id !== id && user.username?.toLowerCase() === input.username)) throw new Error("That username is already in use.");
    if (existing) {
      existing.name = input.name; existing.username = input.username; existing.hospital_id = input.hospitalSlug; existing.department_id = input.departmentCode;
      if (input.password) existing.password_hash = await bcrypt.hash(input.password, 12);
      await save(users); return;
    }
    if (!input.password) throw new Error("Password is required for a new staff account.");
    id = randomUUID();
    users.push({ id, role: "staff", name: input.name, phone: null, username: input.username, hospital_id: input.hospitalSlug, department_id: input.departmentCode, language: "en", theme: "light", password_hash: await bcrypt.hash(input.password, 12), created_at: new Date().toISOString(), active: true });
    await save(users);
  });
  await writes; return id;
}
export async function updateLocalStaff(id: string, action: "activate" | "deactivate" | "reset-password", password?: string): Promise<void> {
  writes = writes.catch(() => undefined).then(async () => {
    const users = await load(); const target = users.find((user) => user.id === id && user.role === "staff");
    if (!target) throw new Error("Staff account not found.");
    if (action === "reset-password") {
      if (!password || password.length < 8) throw new Error("Password must contain at least 8 characters.");
      target.password_hash = await bcrypt.hash(password, 12);
    } else target.active = action === "activate";
    await save(users);
  });
  await writes;
}
