import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, readSession } from "@/lib/auth/session";
import { listLocalStaff, saveLocalStaff, updateLocalStaff } from "@/lib/auth/local-users";

type StaffInput = { id?: string; name?: string; username?: string; password?: string; hospitalSlug?: string; departmentCode?: string; action?: "deactivate" | "activate" | "reset-password" };
const usernamePattern = /^[a-z0-9._-]{3,32}$/;
async function authorize() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const user = await readSession(token);
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Hospital admin access required." }, { status: 403 });
  return null;
}
function failure(error: unknown) {
  const message = error instanceof Error ? error.message : "Could not update staff accounts.";
  return NextResponse.json({ error: message }, { status: /already in use/i.test(message) ? 409 : 400 });
}
export async function GET() {
  const denied = await authorize();
  if (denied) return denied;
  try { return NextResponse.json({ staff: await listLocalStaff() }); }
  catch (error) { console.error("[api/admin/staff] Could not list local staff:", error); return failure(error); }
}
export async function POST(request: NextRequest) { return save(request, false); }
export async function PUT(request: NextRequest) { return save(request, true); }
async function save(request: NextRequest, editing: boolean) {
  const denied = await authorize();
  if (denied) return denied;
  let input: StaffInput;
  try { input = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const name = input.name?.trim() ?? "", username = input.username?.trim().toLowerCase() ?? "";
  const hospitalSlug = input.hospitalSlug?.trim() ?? "", departmentCode = input.departmentCode?.trim() ?? "", password = input.password ?? "";
  if (!name || !usernamePattern.test(username) || !hospitalSlug || !departmentCode || (!editing && password.length < 8) || (editing && password && password.length < 8)) {
    return NextResponse.json({ error: "Enter a name, valid username, hospital, department, and password with at least 8 characters." }, { status: 400 });
  }
  try {
    const id = await saveLocalStaff({ id: editing ? input.id : undefined, name, username, password: password || undefined, hospitalSlug, departmentCode });
    return NextResponse.json({ ok: true, id });
  } catch (error) { console.error("[api/admin/staff] Could not save local staff:", error); return failure(error); }
}
export async function PATCH(request: NextRequest) {
  const denied = await authorize();
  if (denied) return denied;
  let input: StaffInput;
  try { input = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (!input.id || !input.action) return NextResponse.json({ error: "Choose a staff account and action." }, { status: 400 });
  try { await updateLocalStaff(input.id, input.action, input.password); return NextResponse.json({ ok: true }); }
  catch (error) { console.error("[api/admin/staff] Could not update local staff:", error); return failure(error); }
}
