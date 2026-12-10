export type DepartmentId = "GM" | "DC" | "EC" | "PD" | "CARD" | "ENT" | "GYN" | "ORTH";
export type Priority =
  "None" | "Elderly (60+)" | "Pregnant woman" | "Special needs";
export type Status =
  | "Booked"
  | "Waiting"
  | "Your turn soon"
  | "Now serving"
  | "Completed"
  | "Missed"
  | "Rescheduled";
export type Department = {
  id: DepartmentId;
  name: string;
  short: string;
  icon: string;
  room: string;
  avgMinutes: number;
  capacity: number;
  doctors?: Doctor[];
};
export type DoctorStatus = "Present" | "Absent" | "On leave";
export type Doctor = { id: string; name: string; nameKn?: string; specialization: string; specializationKn?: string; status: DoctorStatus; timings: { from: string; to: string }[] };
export type HospitalDepartment = { id: DepartmentId; name: string; nameKn?: string; short: string; icon: string; room: string; avgMinutes: number; capacity: number; doctors: Doctor[] };
export type Hospital = { id: string; name: string; nameKn?: string; area: string; areaKn?: string; departments: HospitalDepartment[] };
export type UserRole = "patient" | "staff" | "admin";
export type AppUser = { id: string; role: UserRole; username: string; password?: string; name: string; phone: string; hospitalId: string; departmentId: DepartmentId | null; active?: boolean };
export type Patient = {
  id: string;
  token: string;
  name: string;
  age: number;
  phone: string;
  department: DepartmentId;
  hospitalId: string;
  departmentId: DepartmentId;
  doctorId: string;
  time: string;
  date: string;
  priority: Priority;
  status: Status;
  arrival: number;
  travel: number;
  delay: number;
  calledAt?: number;
  predictedWait: number;
  actualWait?: number;
  source: "Appointment" | "Walk-in";
};
