import { createHash, randomBytes } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { createClient } from "@supabase/supabase-js";

loadEnvConfig(process.cwd());

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before seeding shared queue data.");
}
const fixturePassword = randomBytes(32).toString("base64url");
const db = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
const stableId = (value: string) => {
  const hex = createHash("sha256").update(`carequeue:${value}`).digest("hex").slice(0, 32).split("");
  hex[12] = "4";
  hex[16] = ((parseInt(hex[16], 16) & 3) | 8).toString(16);
  const id = hex.join("");
  return `${id.slice(0, 8)}-${id.slice(8, 12)}-${id.slice(12, 16)}-${id.slice(16, 20)}-${id.slice(20)}`;
};
const hospitals = [
  ["victoria", "Victoria Hospital", "ವಿಕ್ಟೋರಿಯಾ ಆಸ್ಪತ್ರೆ", "Fort, Bengaluru", "ಬೆಂಗಳೂರು ಕೋಟೆ"],
  ["bowring", "Bowring and Lady Curzon Hospital", "ಬೌರಿಂಗ್ ಮತ್ತು ಲೇಡಿ ಕರ್ಜನ್ ಆಸ್ಪತ್ರೆ", "Shivajinagar", "ಶಿವಾಜಿನಗರ"],
  ["bmc", "Bengaluru Medical College Hospital", "ಬೆಂಗಳೂರು ವೈದ್ಯಕೀಯ ಕಾಲೇಜು ಆಸ್ಪತ್ರೆ", "Fort, Bengaluru", "ಬೆಂಗಳೂರು ಕೋಟೆ"],
  ["manipal", "Manipal Hospital", "ಮಣಿಪಾಲ್ ಆಸ್ಪತ್ರೆ", "Old Airport Road", "ಹಳೆಯ ವಿಮಾನ ನಿಲ್ದಾಣ ರಸ್ತೆ"],
  ["greenlife", "GreenLife Family Clinic", "ಗ್ರೀನ್‌ಲೈಫ್ ಕುಟುಂಬ ಚಿಕಿತ್ಸಾಲಯ", "Jayanagar", "ಜಯನಗರ"],
  ["northstar", "NorthStar Community Hospital", "ನಾರ್ತ್‌ಸ್ಟಾರ್ ಸಮುದಾಯ ಆಸ್ಪತ್ರೆ", "Yelahanka", "ಯಲಹಂಕ"],
] as const;
const departments = [
  ["GM", "General Medicine", "ಸಾಮಾನ್ಯ ವೈದ್ಯಕೀಯ", 8, "Room 2"],
  ["DC", "Dental Care", "ದಂತ ಆರೈಕೆ", 15, "Room 5"],
  ["EC", "Eye Care", "ಕಣ್ಣಿನ ಆರೈಕೆ", 12, "Room 3"],
  ["PD", "Pediatrics", "ಮಕ್ಕಳ ವೈದ್ಯಕೀಯ", 10, "Room 4"],
] as const;
const doctorNames = ["Kavitha Rao", "Naveen Kumar", "Meera Nair", "Arjun Shetty", "Sana Khan", "Ritu Sharma", "Tara Menon", "Vikram Pai"];
const doctorNamesKn = ["ಡಾ. ಕವಿತಾ ರಾವ್", "ಡಾ. ನವೀನ್ ಕುಮಾರ್", "ಡಾ. ಮೀರಾ ನಾಯರ್", "ಡಾ. ಅರ್ಜುನ್ ಶೆಟ್ಟಿ", "ಡಾ. ಸನಾ ಖಾನ್", "ಡಾ. ರಿತು ಶರ್ಮಾ", "ಡಾ. ತಾರಾ ಮೆನನ್", "ಡಾ. ವಿಕ್ರಮ್ ಪೈ"];
const patientNames = ["Ananya Rao", "Ravi Kumar", "Lakshmi Devi", "Arjun Shetty", "Meera Nair", "Suresh Babu", "Divya Hegde", "Kiran Patel", "Pooja Reddy", "Manoj Gowda", "Sana Khan", "Vijay Kumar", "Nisha Rao", "Rahul Das", "Kavya Pai", "Ramesh Naik", "Asha Menon", "Arun Joshi", "Priya Shah", "Mohan Das"];
const localDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

async function findAuthUser(email: string | undefined, phone: string | undefined) {
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const match = data.users.find((user) => (email && user.email === email) || (phone && user.phone === phone));
    if (match) return match;
    if (data.users.length < 1000) break;
  }
  return null;
}

async function ensureAuthUser(input: { username?: string; name: string; phone?: string }) {
  const email = input.username ? `${input.username.trim().toLowerCase()}@carequeue.demo` : input.phone ? `${input.phone}@patients.carequeue.local` : undefined;
  const formattedPhone = input.phone ? `+91${input.phone}` : undefined;
  const existing = await findAuthUser(email, formattedPhone);
  if (existing) {
    const { error } = await db.auth.admin.updateUserById(existing.id, {
      password: fixturePassword, phone: formattedPhone, phone_confirm: true,
      email, email_confirm: Boolean(email), user_metadata: { name: input.name },
    });
    if (error) throw error;
    return existing.id;
  }
  const { data, error } = await db.auth.admin.createUser({
    email, email_confirm: Boolean(email), password: fixturePassword,
    phone: formattedPhone, phone_confirm: Boolean(formattedPhone), user_metadata: { name: input.name },
  });
  if (error || !data.user) throw error ?? new Error(`Could not create ${input.name}`);
  return data.user.id;
}

async function main() {
  const hospitalRows = hospitals.map(([slug, name, name_kn, area, area_kn]) => ({ id: stableId(`hospital:${slug}`), slug, name, name_kn, address: area, address_kn: area_kn, area, area_kn }));
  const { error: hospitalError } = await db.from("hospitals").upsert(hospitalRows, { onConflict: "slug" });
  if (hospitalError) throw hospitalError;
  const hospitalIds = new Map(hospitalRows.map((hospital) => [hospital.slug, hospital.id]));
  const departmentRows = hospitalRows.flatMap((hospital) => departments.map(([code, name, name_kn, avg_consult_minutes, room]) => ({
    id: stableId(`department:${hospital.slug}:${code}`), hospital_id: hospital.id, code, name, name_kn,
    avg_consult_minutes, room, capacity: 12,
  })));
  const { error: departmentError } = await db.from("departments").upsert(departmentRows, { onConflict: "id" });
  if (departmentError) throw departmentError;
  const doctorRows = departmentRows.flatMap((department) => [0, 1].map((index) => {
    const name = `Dr. ${doctorNames[(department.code === "GM" ? 0 : department.code === "DC" ? 2 : department.code === "EC" ? 4 : 6) + index]}`;
    const specialty = ({ GM: "General Physician", DC: "Dentist", EC: "Ophthalmologist", PD: "Pediatrician" } as Record<string, string>)[department.code];
    const specialtyKn = ({ GM: "ಸಾಮಾನ್ಯ ವೈದ್ಯರು", DC: "ದಂತ ವೈದ್ಯರು", EC: "ನೇತ್ರ ತಜ್ಞರು", PD: "ಮಕ್ಕಳ ತಜ್ಞರು" } as Record<string, string>)[department.code];
    const nameIndex = (department.code === "GM" ? 0 : department.code === "DC" ? 2 : department.code === "EC" ? 4 : 6) + index;
    return { id: stableId(`doctor:${department.id}:${index}`), department_id: department.id, name, name_kn: doctorNamesKn[nameIndex], specialization: specialty, specialization_kn: specialtyKn, status: "Present", timings: [{ from: "09:00", to: "13:00" }, { from: "14:00", to: "17:00" }] };
  }));
  const { error: doctorError } = await db.from("doctors").upsert(doctorRows, { onConflict: "id" });
  if (doctorError) throw doctorError;

  const patientProfiles = [] as { id: string; name: string; phone: string }[];
  for (let index = 0; index < patientNames.length; index += 1) {
    const phone = `90000${String(index + 1).padStart(5, "0")}`;
    const id = await ensureAuthUser({ name: patientNames[index], phone });
    const profile = { id, name: patientNames[index], phone, role: "patient", username: null };
    const { error } = await db.from("profiles").upsert(profile, { onConflict: "id" });
    if (error) throw error;
    patientProfiles.push({ id, name: patientNames[index], phone });
  }

  const date = localDate();
  const targetHospital = hospitalRows[0];
  const targetDepartments = departmentRows.filter((department) => department.hospital_id === targetHospital.id);
  const appointments = patientProfiles.map((patient, index) => {
    const department = targetDepartments[index % targetDepartments.length];
    const doctor = doctorRows.find((entry) => entry.department_id === department.id)!;
    const tokenNumber = Math.floor(index / targetDepartments.length) + 1;
    const priority = index === 6 ? "pregnant" : index === 3 ? "elderly" : "none";
    const status = index < 2 ? "completed" : index === 2 ? "called" : "waiting";
    return {
      id: stableId(`appointment:${patient.id}:${date}`), patient_id: patient.id,
      hospital_id: targetHospital.id, department_id: department.id, doctor_id: doctor.id,
      appointment_date: date, slot_time: `${String(9 + Math.floor(index / 4)).padStart(2, "0")}:00`,
      priority, status, token_number: tokenNumber, token_code: `${department.code}-${String(tokenNumber).padStart(3, "0")}`,
      travel_minutes: 15 + (index % 4) * 5, patient_age: 20 + ((index * 7) % 60), reported_delay_minutes: 0,
    };
  });
  const { error: appointmentError } = await db.from("appointments").upsert(appointments, { onConflict: "id" });
  if (appointmentError) throw appointmentError;
  const counters = targetDepartments.map((department) => ({ hospital_id: targetHospital.id, department_id: department.id, appointment_date: date, last_number: 5 }));
  const { error: counterError } = await db.from("token_counters").upsert(counters, { onConflict: "hospital_id,department_id,appointment_date" });
  if (counterError) throw counterError;

  console.info(`Seeded ${hospitalRows.length} hospitals, ${departmentRows.length} departments, ${doctorRows.length} doctors, ${patientProfiles.length} patient fixtures and ${appointments.length} appointments.`);
}

void main().catch((error: unknown) => {
  if (error instanceof Error) {
    console.error(`Seed failed: ${error.message}`);
  } else if (typeof error === "object" && error !== null && "message" in error) {
    const databaseError = error as { message: unknown; code?: unknown; details?: unknown; hint?: unknown };
    console.error("Seed failed:", databaseError.message);
    if (databaseError.code) console.error("Code:", databaseError.code);
    if (databaseError.details) console.error("Details:", databaseError.details);
    if (databaseError.hint) console.error("Hint:", databaseError.hint);
  } else {
    console.error("Seed failed with an unknown error.");
  }
  process.exitCode = 1;
});
