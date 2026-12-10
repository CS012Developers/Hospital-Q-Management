import { departments as departmentCatalog } from "./data";
import { queueOrder } from "./eta";
import type { Patient, DepartmentId, Priority, Status, Hospital, AppUser, Doctor } from "./types";
import { localDateInputValue, localTimeInputValue } from "./time";

const PREFS_KEY = "carequeue-preferences-v1";
const DATA_KEY = "carequeue-local-data-v1";
const CHANNEL = "carequeue-local-sync";
export type QueueState = {
  patients: Patient[]; hospitals: Hospital[]; users: AppUser[]; currentUser: AppUser | null;
  gracePeriod: number; priorityEnabled: boolean; dark: boolean; language: "en" | "kn"; audio: boolean;
};

const departments = [
  ["GM", "General Medicine", "ಸಾಮಾನ್ಯ ವೈದ್ಯಕೀಯ", 8, "Room 2"],
  ["DC", "Dental Care", "ದಂತ ಆರೈಕೆ", 15, "Room 5"],
  ["EC", "Eye Care", "ಕಣ್ಣಿನ ಆರೈಕೆ", 12, "Room 3"],
  ["PD", "Pediatrics", "ಮಕ್ಕಳ ವೈದ್ಯಕೀಯ", 10, "Room 4"],
] as const;
const hospitalsInfo = [
  ["victoria", "Victoria Hospital", "ವಿಕ್ಟೋರಿಯಾ ಆಸ್ಪತ್ರೆ", "Fort, Bengaluru", "ಬೆಂಗಳೂರು ಕೋಟೆ"],
  ["bowring", "Bowring and Lady Curzon Hospital", "ಬೌರಿಂಗ್ ಮತ್ತು ಲೇಡಿ ಕರ್ಜನ್ ಆಸ್ಪತ್ರೆ", "Shivajinagar", "ಶಿವಾಜಿನಗರ"],
  ["bmc", "Bengaluru Medical College Hospital", "ಬೆಂಗಳೂರು ವೈದ್ಯಕೀಯ ಕಾಲೇಜು ಆಸ್ಪತ್ರೆ", "Fort, Bengaluru", "ಬೆಂಗಳೂರು ಕೋಟೆ"],
  ["manipal", "Manipal Hospital", "ಮಣಿಪಾಲ್ ಆಸ್ಪತ್ರೆ", "Old Airport Road", "ಹಳೆಯ ವಿಮಾನ ನಿಲ್ದಾಣ ರಸ್ತೆ"],
  ["greenlife", "GreenLife Family Clinic", "ಗ್ರೀನ್‌ಲೈಫ್ ಕುಟುಂಬ ಚಿಕಿತ್ಸಾಲಯ", "Jayanagar", "ಜಯನಗರ"],
  ["northstar", "NorthStar Community Hospital", "ನಾರ್ತ್‌ಸ್ಟಾರ್ ಸಮುದಾಯ ಆಸ್ಪತ್ರೆ", "Yelahanka", "ಯಲಹಂಕ"],
] as const;
const doctorNames = ["Kavitha Rao", "Naveen Kumar", "Meera Nair", "Arjun Shetty", "Sana Khan", "Ritu Sharma", "Tara Menon", "Vikram Pai"];
const doctorNamesKn = ["ಡಾ. ಕವಿತಾ ರಾವ್", "ಡಾ. ನವೀನ್ ಕುಮಾರ್", "ಡಾ. ಮೀರಾ ನಾಯರ್", "ಡಾ. ಅರ್ಜುನ್ ಶೆಟ್ಟಿ", "ಡಾ. ಸನಾ ಖಾನ್", "ಡಾ. ರಿತು ಶರ್ಮಾ", "ಡಾ. ತಾರಾ ಮೆನನ್", "ಡಾ. ವಿಕ್ರಮ್ ಪೈ"];
const specialty: Record<string, string> = { GM: "General Physician", DC: "Dentist", EC: "Ophthalmologist", PD: "Pediatrician" };
const specialtyKn: Record<string, string> = { GM: "ಸಾಮಾನ್ಯ ವೈದ್ಯರು", DC: "ದಂತ ವೈದ್ಯರು", EC: "ನೇತ್ರ ತಜ್ಞರು", PD: "ಮಕ್ಕಳ ತಜ್ಞರು" };
const namesByDepartment = { GM: 0, DC: 2, EC: 4, PD: 6 } as const;
const seededHospitals: Hospital[] = hospitalsInfo.map(([id, name, nameKn, area, areaKn]) => ({
  id, name, nameKn, area, areaKn,
  departments: departments.map(([code, title, titleKn, avgMinutes, room]) => {
    const base = namesByDepartment[code];
    return { id: code, name: title, nameKn: titleKn, short: code, icon: departmentCatalog.find((item) => item.id === code)?.icon ?? "✚", room, avgMinutes, capacity: 12,
      doctors: [0, 1].map((index) => ({ id: `${id}-${code.toLowerCase()}-${index + 1}`, name: `Dr. ${doctorNames[base + index]}`, nameKn: doctorNamesKn[base + index], specialization: specialty[code], specializationKn: specialtyKn[code], status: "Present" as const, timings: [{ from: "09:00", to: "13:00" }, { from: "14:00", to: "17:00" }] })) };
  }),
}));

export const initialState: QueueState = { patients: [], hospitals: seededHospitals, users: [], currentUser: null, gracePeriod: 5, priorityEnabled: true, dark: false, language: "en", audio: false };
type LocalData = { hospitals: Hospital[]; patients: Patient[]; users: AppUser[] };
function readLocalData(): LocalData {
  if (typeof window === "undefined") return { hospitals: seededHospitals, patients: [], users: [] };
  try {
    const saved = localStorage.getItem(DATA_KEY);
    if (!saved) return { hospitals: seededHospitals, patients: seededAppointments(), users: [] };
    const parsed = JSON.parse(saved) as Partial<LocalData>;
    return { hospitals: Array.isArray(parsed.hospitals) && parsed.hospitals.length ? parsed.hospitals : seededHospitals, patients: Array.isArray(parsed.patients) ? parsed.patients : [], users: Array.isArray(parsed.users) ? parsed.users : [] };
  } catch { return { hospitals: seededHospitals, patients: seededAppointments(), users: [] }; }
}
function seededAppointments(): Patient[] {
  const date = localDateInputValue();
  const fixtures: [string, string, string, string, string, string, Status][] = [
    ["Ananya Rao", "9000000001", "victoria", "GM", "victoria-gm-1", "09:00", "Waiting"],
    ["Ravi Kumar", "9000000002", "victoria", "GM", "victoria-gm-2", "09:30", "Now serving"],
    ["Lakshmi Devi", "9000000003", "victoria", "GM", "victoria-gm-1", "10:00", "Waiting"],
    ["Arjun Shetty", "9000000004", "victoria", "DC", "victoria-dc-1", "10:30", "Waiting"],
    ["Meera Nair", "9000000005", "bowring", "EC", "bowring-ec-1", "11:00", "Booked"],
  ];
  return fixtures.map(([name, phone, hospitalId, departmentId, doctorId, time, status], i) => ({ id: `demo-${i + 1}`, token: `${departmentId}-${String(i + 1).padStart(3, "0")}`, name, phone, age: 30 + i, department: departmentId as DepartmentId, departmentId: departmentId as DepartmentId, hospitalId, doctorId, time, date, priority: "None", status, arrival: Date.now() - i * 60000, travel: 15, delay: 0, predictedWait: i * 8, source: "Appointment" }));
}
function writeLocalData(data: LocalData) {
  if (typeof window === "undefined") return;
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
  window.dispatchEvent(new Event("carequeue-local-change"));
  if ("BroadcastChannel" in window) { const channel = new BroadcastChannel(CHANNEL); channel.postMessage("changed"); channel.close(); }
}
export function loadState(): QueueState {
  if (typeof window === "undefined") return initialState;
  try { const saved = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") as Partial<QueueState>; return { ...initialState, ...readLocalData(), dark: saved.dark ?? false, language: saved.language ?? "en", audio: saved.audio ?? false }; }
  catch { return { ...initialState, ...readLocalData() }; }
}
export function saveState(s: QueueState) {
  if (typeof window === "undefined") return;
  localStorage.setItem(PREFS_KEY, JSON.stringify({ dark: s.dark, language: s.language, audio: s.audio }));
}
export async function loadQueueData(): Promise<Pick<QueueState, "patients" | "hospitals" | "users">> { return readLocalData(); }
export function subscribeQueueChanges(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const listener = () => onChange();
  window.addEventListener("storage", listener); window.addEventListener("carequeue-local-change", listener);
  const channel = "BroadcastChannel" in window ? new BroadcastChannel(CHANNEL) : null;
  channel?.addEventListener("message", listener);
  return () => { window.removeEventListener("storage", listener); window.removeEventListener("carequeue-local-change", listener); channel?.close(); };
}

export async function createAppointment(input: { hospitalSlug: string; departmentCode: DepartmentId; doctorId: string; date: string; time: string; priority: Priority; travel: number; age: number; name?: string; phone?: string }): Promise<string> {
  if (!/^\d{2}:\d{2}$/.test(input.time)) throw new Error("Choose a valid appointment time.");
  const data = readLocalData(); const dept = data.hospitals.find((h) => h.id === input.hospitalSlug)?.departments.find((d) => d.id === input.departmentCode);
  if (!dept) throw new Error("Department not found.");
  const sameDay = data.patients.filter((p) => p.hospitalId === input.hospitalSlug && p.departmentId === input.departmentCode && p.date === input.date);
  // Tokens show department + sequence only, so sequence across hospitals too
  // to keep that visible code unique within a department and appointment date.
  const departmentDay = data.patients.filter((p) => p.departmentId === input.departmentCode && p.date === input.date);
  const lastTokenNumber = departmentDay.reduce((max, patient) => {
    const match = new RegExp(`^${input.departmentCode}-?(\\d+)$`, "i").exec(patient.token.trim());
    return Math.max(max, match ? Number(match[1]) : 0);
  }, 0);
  const token = `${input.departmentCode}-${String(lastTokenNumber + 1).padStart(3, "0")}`;
  const id = `local-${globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)}`;
  data.patients.push({ id, token, name: input.name?.trim() || "Patient", phone: input.phone ?? "", age: input.age, department: input.departmentCode, hospitalId: input.hospitalSlug, departmentId: input.departmentCode, doctorId: input.doctorId, time: input.time, date: input.date, priority: input.priority, status: "Waiting", arrival: Date.now(), travel: input.travel, delay: 0, predictedWait: sameDay.length * dept.avgMinutes, source: "Appointment" });
  writeLocalData(data); return token;
}
export async function persistPatientChanges(_before: Patient[], after: Patient[]): Promise<void> { const data = readLocalData(); writeLocalData({ ...data, patients: after }); }
export async function submitFeedback(appointmentId: string, rating: number, comment: string): Promise<void> {
  if (!appointmentId || rating < 1 || rating > 5) throw new Error("Choose a rating before submitting feedback.");
  try { const feedback = JSON.parse(localStorage.getItem("carequeue-feedback-v1") ?? "[]") as unknown[]; feedback.push({ appointmentId, rating, comment: comment.trim(), createdAt: new Date().toISOString() }); localStorage.setItem("carequeue-feedback-v1", JSON.stringify(feedback)); } catch { throw new Error("Could not save feedback on this device."); }
}
export async function saveDoctorRecord(input: { hospitalSlug: string; departmentCode: DepartmentId; doctor: Doctor }): Promise<void> {
  const data = readLocalData(); const hospital = data.hospitals.find((h) => h.id === input.hospitalSlug); const department = hospital?.departments.find((d) => d.id === input.departmentCode);
  if (!department) throw new Error("Department not found.");
  const existing = department.doctors.findIndex((doctor) => doctor.id === input.doctor.id);
  const doctors = [...department.doctors]; if (existing < 0) doctors.push(input.doctor); else doctors[existing] = input.doctor;
  const hospitals = data.hospitals.map((item) => item.id !== hospital!.id ? item : { ...item, departments: item.departments.map((dep) => dep.id === department.id ? { ...dep, doctors } : dep) });
  writeLocalData({ ...data, hospitals });
}
export async function removeDoctorRecord(doctorId: string): Promise<void> { const data = readLocalData(); const hospitals = data.hospitals.map((h) => ({ ...h, departments: h.departments.map((d) => ({ ...d, doctors: d.doctors.filter((doctor) => doctor.id !== doctorId) })) })); writeLocalData({ ...data, hospitals }); }
export function getDepartmentStats(patients: Patient[], id: DepartmentId, hospitalId?: string) {
  const rows = patients.filter((p) => p.departmentId === id && (!hospitalId || p.hospitalId === hospitalId));
  return { waiting: rows.filter((p) => ["Waiting", "Booked", "Your turn soon"].includes(p.status)).length, now: rows.find((p) => p.status === "Now serving"), next: queueOrder(rows).slice(0, 5), delay: Math.max(0, ...rows.map((p) => p.delay)) };
}
export function setStatus(patients: Patient[], id: string, status: Status): Patient[] { return patients.map((p) => p.id === id ? { ...p, status, calledAt: status === "Now serving" ? Date.now() : undefined } : p); }
