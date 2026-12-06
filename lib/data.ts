import type { Department, Patient, DepartmentId, Priority } from "./types";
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
