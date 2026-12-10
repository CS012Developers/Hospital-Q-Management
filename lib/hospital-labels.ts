import type { DepartmentId, Doctor } from "./types";

export function tField<T extends object>(entity: T, field: keyof T, language: "en" | "kn") {
  const values = entity as unknown as Record<string, unknown>;
  const key = String(field);
  const english = values[key];
  const kannada = values[`${key}Kn`] ?? values[`${key}_kn`];
  if (language === "kn" && typeof kannada === "string" && kannada.trim()) return kannada;
  return typeof english === "string" ? english : "";
}

export function departmentLabel(id: DepartmentId, kannada: boolean) {
  if (!kannada) return ({ GM: "General Medicine", CARD: "Cardiology", ENT: "ENT", DC: "Dental", EC: "Eye Care", PD: "Pediatrics", GYN: "Gynecology", ORTH: "Orthopedics" } as Record<DepartmentId, string>)[id];
  return ({ GM: "ಸಾಮಾನ್ಯ ವೈದ್ಯಕೀಯ", CARD: "ಹೃದ್ರೋಗ", ENT: "ಕಿವಿ, ಮೂಗು ಮತ್ತು ಗಂಟಲು", DC: "ದಂತ ಆರೈಕೆ", EC: "ಕಣ್ಣಿನ ಆರೈಕೆ", PD: "ಮಕ್ಕಳ ವಿಭಾಗ", GYN: "ಸ್ತ್ರೀರೋಗ", ORTH: "ಮೂಳೆ ಚಿಕಿತ್ಸೆ" } as Record<DepartmentId, string>)[id];
}

export function specializationLabel(value: string, kannada: boolean) {
  if (!kannada) return value;
  return ({ "General Physician": "ಸಾಮಾನ್ಯ ವೈದ್ಯರು", "Internal Medicine": "ಆಂತರಿಕ ವೈದ್ಯಕೀಯ", Cardiologist: "ಹೃದ್ರೋಗ ತಜ್ಞ", "ENT Specialist": "ಇಎನ್‌ಟಿ ತಜ್ಞ", Dentist: "ದಂತ ವೈದ್ಯರು", Ophthalmologist: "ನೇತ್ರ ತಜ್ಞ", Pediatrician: "ಮಕ್ಕಳ ತಜ್ಞ", Gynecologist: "ಸ್ತ್ರೀರೋಗ ತಜ್ಞ", "Orthopedic Surgeon": "ಮೂಳೆ ಶಸ್ತ್ರಚಿಕಿತ್ಸಕ", "Family Physician": "ಕುಟುಂಬ ವೈದ್ಯರು", "Eye Specialist": "ಕಣ್ಣಿನ ತಜ್ಞ" } as Record<string, string>)[value] ?? value;
}

export function doctorSpecializationLabel(doctor: Doctor, language: "en" | "kn") {
  const field = tField(doctor, "specialization", language);
  return language === "kn" && field === doctor.specialization
    ? specializationLabel(doctor.specialization, true)
    : field;
}

export function effectiveDoctorStatus(doctor: Doctor, now = new Date()) {
  if (doctor.status !== "Present") return doctor.status;
  const current = now.getHours() * 60 + now.getMinutes();
  const inSession = doctor.timings.some(({ from, to }) => {
    const [fh, fm] = from.split(":").map(Number), [th, tm] = to.split(":").map(Number);
    return current >= fh * 60 + fm && current < th * 60 + tm;
  });
  return inSession ? "Present" : "Not in session";
}

export function priorityLabel(value: string, kannada: boolean) {
  if (!kannada) return value === "None" ? "Standard" : value;
  return ({ "None": "ಸಾಮಾನ್ಯ", "Elderly (60+)": "ಹಿರಿಯರು", "Pregnant woman": "ಗರ್ಭಿಣಿ", "Special needs": "ವಿಶೇಷ ನೆರವು" } as Record<string, string>)[value] ?? value;
}

export function queueStatusLabel(value: string, kannada: boolean) {
  if (!kannada) return value;
  return ({ Booked: "ಬುಕ್ ಆಗಿದೆ", Waiting: "ಕಾಯುತ್ತಿದ್ದಾರೆ", "Your turn soon": "ನಿಮ್ಮ ಸರದಿ ಹತ್ತಿರದಲ್ಲಿದೆ", "Now serving": "ಈಗ ಸೇವೆ", Completed: "ಪೂರ್ಣಗೊಂಡಿದೆ", Missed: "ಬರಲಿಲ್ಲ", Rescheduled: "ಮರುನಿಗದಿಯಾಗಿದೆ" } as Record<string, string>)[value] ?? value;
}
