import type { Department, DepartmentId } from "./types";

// These display defaults are labels/icons only; operational data comes from Supabase.
export const departments: Department[] = [
  { id: "GM", name: "General Medicine", short: "General", icon: "✚", room: "", avgMinutes: 10, capacity: 12 },
  { id: "DC", name: "Dental Care", short: "Dental", icon: "✳", room: "", avgMinutes: 10, capacity: 12 },
  { id: "EC", name: "Eye Care", short: "Eye care", icon: "◉", room: "", avgMinutes: 10, capacity: 12 },
  { id: "PD", name: "Pediatrics", short: "Pediatrics", icon: "♡", room: "", avgMinutes: 10, capacity: 12 },
  { id: "CARD", name: "Cardiology", short: "Cardiology", icon: "♡", room: "", avgMinutes: 10, capacity: 12 },
  { id: "ENT", name: "ENT", short: "ENT", icon: "◉", room: "", avgMinutes: 10, capacity: 12 },
  { id: "GYN", name: "Gynecology", short: "Gynecology", icon: "✿", room: "", avgMinutes: 10, capacity: 12 },
  { id: "ORTH", name: "Orthopedics", short: "Orthopedics", icon: "✚", room: "", avgMinutes: 10, capacity: 12 },
];

export const departmentById = (id: DepartmentId) =>
  departments.find((department) => department.id === id) ?? departments[0];
