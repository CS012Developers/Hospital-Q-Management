"use client";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { Layout } from "@/components/Shell";
import { useQueue } from "@/components/QueueContext";
import { getDepartmentStats } from "@/lib/api";
import { queueOrder } from "@/lib/eta";
import { departmentLabel, tField } from "@/lib/hospital-labels";
import { effectiveDoctorStatus } from "@/lib/hospital-labels";
export default function DepartmentQueuePage() {
  const params = useParams<{ hospitalId: string; departmentId: string }>();
  const q = useQueue(), hospital = q.hospitals.find((h) => h.id === params.hospitalId);
  const dep = hospital?.departments.find((d) => d.id === params.departmentId);
  if (!hospital || !dep) notFound();
  const kn = q.language === "kn";
  const rows = queueOrder(q.patients.filter((p) => p.hospitalId === hospital.id && p.departmentId === dep.id), q.priorityEnabled);
  const stats = getDepartmentStats(q.patients, dep.id, hospital.id);
  const current = q.patients.find((p) => p.hospitalId === hospital.id && p.departmentId === dep.id && p.status === "Now serving");
  const doctor = dep.doctors.find((d) => d.status === "Present") ?? dep.doctors[0];
  const doctorStatus = doctor ? effectiveDoctorStatus(doctor) : "Absent";
  const masked = (name: string) => { const parts = name.trim().split(/\s+/); return parts[0][0] + "*** " + (parts[1]?.[0] ?? "") + "."; };
  const priority = (p: typeof rows[number]) => kn ? ({ "None": "ಸಾಮಾನ್ಯ", "Elderly (60+)": "ಹಿರಿಯರು", "Pregnant woman": "ಗರ್ಭಿಣಿ", "Special needs": "ವಿಶೇಷ ನೆರವು" }[p.priority]) : p.priority === "None" ? "Standard" : p.priority;
  return <Layout><main className="page-wrap department-queue-page">
    <nav className="breadcrumbs"><Link href="/">{kn ? "ಆಸ್ಪತ್ರೆಗಳು" : "Hospitals"}</Link><span>›</span><Link href={"/hospital/" + hospital.id}>{tField(hospital, "name", kn ? "kn" : "en")}</Link><span>›</span><b>{tField(dep, "name", kn ? "kn" : "en")}</b></nav>
    <header className="hospital-heading"><span className="eyebrow">{tField(hospital, "name", kn ? "kn" : "en")} · {dep.room}</span><h1>{departmentLabel(dep.id, kn)} {kn ? "ಸರದಿ" : "queue"}</h1><p>{kn ? "ಪ್ರತಿ ಆಸ್ಪತ್ರೆ ಮತ್ತು ವಿಭಾಗದ ಸರದಿ ಪ್ರತ್ಯೇಕವಾಗಿದೆ." : "This queue is separate for this hospital and department."}</p></header>
    {doctorStatus === "Absent" && <div className="doctor-warning" role="alert">⚠ {kn ? "ವೈದ್ಯರು ಗೈರು. ಬುಕ್ಕಿಂಗ್ ಮಾಡುವ ಮೊದಲು ಸಿಬ್ಬಂದಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ." : "The doctor is absent. Please contact staff before booking."}</div>}
    <section className="queue-summary-grid"><article className="queue-summary"><span>{kn ? "ಈಗ ಸೇವೆ" : "Now serving"}</span><strong>{current?.token ?? "—"}</strong><small>{current ? masked(current.name) : kn ? "ಮುಂದಿನ ರೋಗಿಗೆ ಸಿದ್ಧ" : "Ready for the next patient"}</small></article><article className="queue-summary"><span>{kn ? "ಕಾಯುತ್ತಿರುವವರು" : "Patients waiting"}</span><strong>{stats.waiting}</strong><small>{kn ? "ಈ ವಿಭಾಗದಲ್ಲಿ" : "In this department"}</small></article><article className="queue-summary"><span>{kn ? "ಅಂದಾಜು ಕಾಯುವಿಕೆ" : "Estimated wait"}</span><strong>~{stats.waiting * dep.avgMinutes} {kn ? "ನಿ" : "min"}</strong><small>{kn ? "ಪ್ರತಿ ಭೇಟಿಗೆ" : dep.avgMinutes + " min per visit"}</small></article></section>
    <section className="card waiting-list-card"><div className="card-heading"><div><h2>{kn ? "ಕಾಯುತ್ತಿರುವ ರೋಗಿಗಳು" : "Waiting patients"}</h2><p>{stats.waiting} {kn ? "ರೋಗಿಗಳು" : "patients in this queue"}</p></div>{doctorStatus === "Absent" || doctorStatus === "Not in session" ? <button className="btn-primary" disabled>{kn ? "ಟೋಕನ್ ಬುಕ್" : "Book token"}</button> : <Link className="btn-primary" href={"/book?hospitalId=" + hospital.id + "&departmentId=" + dep.id + (doctor ? "&doctorId=" + doctor.id : "")}>{kn ? "ಟೋಕನ್ ಬುಕ್" : "Book token"}</Link>}</div>
      {rows.filter((p) => p.status !== "Now serving").map((p, i) => <div className="waiting-patient-row" key={p.id}><span className="queue-number">{String(i + 1).padStart(2, "0")}</span><div><b>{p.token}</b><small>{masked(p.name)}</small></div><span className={"priority-badge " + (p.priority === "None" ? "standard" : "priority")}>{priority(p)}</span><b className="waiting-eta">~{i * dep.avgMinutes} {kn ? "ನಿ" : "min"}</b></div>)}
      {!rows.length && <p className="empty-state">{kn ? "ಇನ್ನೂ ಯಾರೂ ಸರದಿಯಲ್ಲಿ ಇಲ್ಲ. ಟೋಕನ್ ಬುಕ್ ಮಾಡಿ." : "No one is waiting yet. Book a token to join the queue."}</p>}
    </section>
  </main></Layout>;
}
