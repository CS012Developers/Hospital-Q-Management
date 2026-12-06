export type DepartmentId = "GM" | "DC" | "EC" | "PD";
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
};
export type Patient = {
  id: string;
  token: string;
  name: string;
  age: number;
  phone: string;
  department: DepartmentId;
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
