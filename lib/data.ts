import type { Department, Patient, DepartmentId, Priority, Hospital, AppUser } from "./types";
// Demo-only credentials are stored client-side for this localStorage prototype.
// A real authentication service must never expose account passwords to the browser.
export const demoUsers: AppUser[] = [
  { id: "demo-staff-1", role: "staff", username: "staff1", password: "staff123", name: "Ravi Kumar", phone: "", hospitalId: "victoria", departmentId: "GM" },
  { id: "demo-admin-1", role: "admin", username: "admin1", password: "admin123", name: "Hospital Admin", phone: "", hospitalId: "victoria", departmentId: null },
];
export const departments: Department[] = [
  {
    id: "GM",
    name: "General Medicine",
    short: "General",
    icon: "✚",
    room: "Room 2",
    avgMinutes: 8,
    capacity: 12,
  },
  {
    id: "DC",
    name: "Dental Care",
    short: "Dental",
    icon: "✳",
    room: "Room 5",
    avgMinutes: 15,
    capacity: 8,
  },
  {
    id: "EC",
    name: "Eye Care",
    short: "Eye care",
    icon: "◉",
    room: "Room 3",
    avgMinutes: 12,
    capacity: 10,
  },
  {
    id: "PD",
    name: "Pediatrics",
    short: "Pediatrics",
    icon: "♡",
    room: "Room 4",
    avgMinutes: 10,
    capacity: 10,
  },
  { id: "CARD", name: "Cardiology", short: "Cardiology", icon: "♡", room: "Room 6", avgMinutes: 15, capacity: 8 },
  { id: "ENT", name: "ENT", short: "ENT", icon: "◉", room: "Room 7", avgMinutes: 12, capacity: 10 },
  { id: "GYN", name: "Gynecology", short: "Gynecology", icon: "✿", room: "Room 8", avgMinutes: 15, capacity: 8 },
  { id: "ORTH", name: "Orthopedics", short: "Orthopedics", icon: "✚", room: "Room 9", avgMinutes: 15, capacity: 8 },
];
const session = [{ from: "09:00", to: "13:00" }, { from: "16:00", to: "18:00" }];
const doctor = (id: string, name: string, specialization: string, status: "Present" | "Absent" | "On leave" = "Present") => ({ id, name, specialization, status, timings: session });
const makeDepartment = (id: DepartmentId, doctors: Hospital["departments"][number]["doctors"]) => {
  const base = departments.find((d) => d.id === id)!;
  return { ...base, doctors };
};
// Demo directory mirrors a future hospitals/departments/doctors database.
// Queue records reference these IDs so patients stay scoped to one clinic.
export const hospitals: Hospital[] = [
  { id: "victoria", name: "Victoria Hospital", area: "Kalaburagi Road", departments: [makeDepartment("GM", [doctor("vic-gm-1", "Dr. Kavitha Rao", "General Physician"), doctor("vic-gm-2", "Dr. Naveen Kumar", "Internal Medicine", "On leave")]), makeDepartment("CARD", [doctor("vic-card-1", "Dr. Arjun Shetty", "Cardiologist")]), makeDepartment("ENT", [doctor("vic-ent-1", "Dr. Meera Nair", "ENT Specialist", "Absent")]), makeDepartment("DC", [doctor("vic-dc-1", "Dr. Sana Khan", "Dentist")]), makeDepartment("EC", [doctor("vic-ec-1", "Dr. Ritu Sharma", "Ophthalmologist")]), makeDepartment("PD", [doctor("vic-pd-1", "Dr. Tara Menon", "Pediatrician")]), makeDepartment("GYN", [doctor("vic-gyn-1", "Dr. Pooja Reddy", "Gynecologist")]), makeDepartment("ORTH", [doctor("vic-orth-1", "Dr. Vikram Pai", "Orthopedic Surgeon")])] },
  { id: "bowring", name: "Bowring and Lady Curzon Hospital", area: "Shivajinagar", departments: [makeDepartment("GM", [doctor("bow-gm-1", "Dr. Lakshmi Devi", "General Physician")]), makeDepartment("CARD", [doctor("bow-card-1", "Dr. Suresh Babu", "Cardiologist")]), makeDepartment("ENT", [doctor("bow-ent-1", "Dr. Asha Menon", "ENT Specialist")]), makeDepartment("PD", [doctor("bow-pd-1", "Dr. Isha Bhat", "Pediatrician")]), makeDepartment("GYN", [doctor("bow-gyn-1", "Dr. Farah Ali", "Gynecologist")])] },
  { id: "nimhans", name: "Bengaluru Medical College Hospital", area: "Fort, Bengaluru", departments: [makeDepartment("GM", [doctor("bmc-gm-1", "Dr. Deepak Shetty", "General Physician")]), makeDepartment("DC", [doctor("bmc-dc-1", "Dr. Divya Hegde", "Dentist")]), makeDepartment("EC", [doctor("bmc-ec-1", "Dr. Priya Shah", "Ophthalmologist")]), makeDepartment("ORTH", [doctor("bmc-orth-1", "Dr. Manoj Gowda", "Orthopedic Surgeon")])] },
  { id: "manipal", name: "Manipal Hospital", area: "Old Airport Road", departments: [makeDepartment("GM", [doctor("man-gm-1", "Dr. Kiran Patel", "Internal Medicine")]), makeDepartment("CARD", [doctor("man-card-1", "Dr. Rahul Das", "Cardiologist")]), makeDepartment("ENT", [doctor("man-ent-1", "Dr. Nisha Rao", "ENT Specialist")]), makeDepartment("ORTH", [doctor("man-orth-1", "Dr. Ramesh Naik", "Orthopedic Surgeon")])] },
  { id: "greenlife", name: "GreenLife Family Clinic", area: "Jayanagar", departments: [makeDepartment("GM", [doctor("green-gm-1", "Dr. Ananya Rao", "Family Physician")]), makeDepartment("DC", [doctor("green-dc-1", "Dr. Kavya Pai", "Dentist")]), makeDepartment("EC", [doctor("green-ec-1", "Dr. Sneha Kulkarni", "Eye Specialist")]), makeDepartment("GYN", [doctor("green-gyn-1", "Dr. Aditi Rao", "Gynecologist")])] },
];
const names = [
  "Ananya Rao",
  "Ravi Kumar",
  "Lakshmi Devi",
  "Arjun Shetty",
  "Meera Nair",
  "Suresh Babu",
  "Divya Hegde",
  "Kiran Patel",
  "Pooja Reddy",
  "Manoj Gowda",
  "Sana Khan",
  "Vijay Kumar",
  "Nisha Rao",
  "Rahul Das",
  "Kavya Pai",
  "Ramesh Naik",
  "Asha Menon",
  "Arun Joshi",
  "Priya Shah",
  "Mohan Das",
  "Sneha Kulkarni",
  "Ganesh Rao",
  "Isha Bhat",
  "Deepak Shetty",
  "Farah Ali",
  "Naveen Kumar",
  "Ritu Sharma",
  "Sanjay Rao",
  "Tara Menon",
  "Vikram Pai",
];
const priorities: Priority[] = [
  "None",
  "None",
  "None",
  "Elderly (60+)",
  "None",
  "None",
  "Pregnant woman",
  "None",
  "Special needs",
  "None",
];
export const seedPatients: Patient[] = names.map((name, i) => {
  const d = departments[i % 4];
  const token = `${d.id}-${String(Math.floor(i / 4) + 1).padStart(3, "0")}`;
  const status =
    i < 4 ? "Now serving" : i < 18 ? "Waiting" : i === 18 ? "Missed" : "Booked";
  return {
    id: `p${i + 1}`,
    token,
    name,
    age: 22 + ((i * 7) % 61),
    phone: `98765${String(43000 + i).slice(-5)}`,
    department: d.id,
    hospitalId: "victoria",
    departmentId: d.id,
    doctorId: "vic-" + d.id.toLowerCase() + "-1",
    date: new Date().toISOString().slice(0, 10),
    time: `${String(9 + Math.floor(i / 4)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`,
    priority: priorities[i % priorities.length],
    status,
    arrival: i,
    travel: 10 + (i % 4) * 5,
    delay: 0,
    predictedWait: i < 4 ? 0 : (i % 8) * d.avgMinutes,
    actualWait: i < 4 ? 12 + i * 3 : undefined,
    source: "Appointment",
  };
});
export const departmentById = (id: DepartmentId) =>
  departments.find((d) => d.id === id)!;
