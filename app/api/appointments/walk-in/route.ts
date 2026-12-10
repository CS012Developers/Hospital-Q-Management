import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { randomBytes, randomUUID } from "node:crypto";
import { getAdminSupabase } from "@/lib/supabase/admin";

type WalkInInput = { hospitalSlug: string; departmentCode: string; doctorId: string; name: string; phone: string; age: number; date: string; time: string };

export async function POST(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const admin = getAdminSupabase();
  if (!url || !key || !admin) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  const input = await request.json() as WalkInInput;
  if (!input.name.trim() || (input.phone && !/^\d{10}$/.test(input.phone)) || !/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time)) {
    return NextResponse.json({ error: "Enter a name, an optional valid 10-digit phone number, date and time." }, { status: 400 });
  }
  const response = NextResponse.json({ ok: true });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items) => items.forEach(({ name, value, options }) => response.cookies.set(name, value, options)),
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { data: staff } = await supabase.from("profiles").select("role,hospital_id").eq("id", user.id).single();
  if (!staff || !["staff", "admin"].includes(staff.role)) return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  const { data: hospital, error: hospitalError } = await supabase.from("hospitals").select("id").eq("slug", input.hospitalSlug).single();
  if (hospitalError || !hospital) return NextResponse.json({ error: "Hospital not found." }, { status: 404 });
  if (staff.role === "staff" && staff.hospital_id !== hospital.id) return NextResponse.json({ error: "This hospital is outside your account access." }, { status: 403 });
  const { data: department, error: departmentError } = await supabase.from("departments").select("id").eq("hospital_id", hospital.id).eq("code", input.departmentCode).single();
  if (departmentError || !department) return NextResponse.json({ error: "Department not found." }, { status: 404 });

  const phone = input.phone;
  const { data: existing } = phone ? await admin.from("profiles").select("id,role").eq("phone", phone).maybeSingle() : { data: null };
  if (existing && existing.role !== "patient") return NextResponse.json({ error: "That phone belongs to a staff or admin account." }, { status: 409 });
  let patientId = existing?.id as string | undefined;
  if (!patientId) {
    const { data: created, error } = await admin.auth.admin.createUser({
      ...(phone ? { phone: `+91${phone}`, phone_confirm: true } : { email: `walkin-${randomUUID()}@carequeue.invalid`, email_confirm: true }),
      password: randomBytes(32).toString("base64url"), user_metadata: { name: input.name.trim() },
    });
    if (error || !created.user) return NextResponse.json({ error: error?.message ?? "Could not create patient profile." }, { status: 400 });
    patientId = created.user.id;
  }
  const { error: profileError } = await admin.from("profiles").upsert({ id: patientId, name: input.name.trim(), phone: phone || null, role: "patient" }, { onConflict: "id" });
  if (profileError) return NextResponse.json({ error: profileError.message }, { status: 400 });
  const { error: bookingError } = await supabase.rpc("create_walk_in", {
    p_patient_id: patientId, p_hospital_id: hospital.id, p_department_id: department.id,
    p_doctor_id: input.doctorId, p_appointment_date: input.date, p_slot_time: input.time,
    p_patient_age: input.age,
  });
  if (bookingError) return NextResponse.json({ error: bookingError.message }, { status: 400 });
  return response;
}
