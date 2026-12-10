"use client";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { Layout } from "@/components/Shell";
import { useQueue } from "@/components/QueueContext";
import { getDepartmentStats } from "@/lib/api";
import type { Doctor } from "@/lib/types";
import { departmentLabel, doctorSpecializationLabel, effectiveDoctorStatus, tField } from "@/lib/hospital-labels";
import { formatSlot } from "@/lib/time";
export default function HospitalPage() {
  const params = useParams<{ hospitalId: string }>();
  const q = useQueue(), hospital = q.hospitals.find((h) => h.id === params.hospitalId);
  if (!hospital) notFound();
  const kn = q.language === "kn";
  const statusText = (s: string) => kn ? ({ Present: "ಹಾಜರಿದ್ದಾರೆ", Absent: "ಗೈರು", "On leave": "ರಜೆಯಲ್ಲಿದ್ದಾರೆ", "Not in session": "ಈಗ ಸೇವೆಯಿಲ್ಲ" }[s] ?? s) : s;
  return <Layout><main className="page-wrap hospital-page">
    <nav className="breadcrumbs"><Link href="/">{kn ? "ಆಸ್ಪತ್ರೆಗಳು" : "Hospitals"}</Link><span>›</span><b>{tField(hospital, "name", kn ? "kn" : "en")}</b></nav>
    <Link className="btn-outline back-button" href="/">{kn ? "← ಆಸ್ಪತ್ರೆಗಳ ಪಟ್ಟಿಗೆ" : "← Back to hospitals"}</Link>
    <header className="hospital-heading"><span className="eyebrow">{tField(hospital, "area", kn ? "kn" : "en")}</span><h1>{tField(hospital, "name", kn ? "kn" : "en")}</h1><p>{hospital.departments.length} {kn ? "ವಿಭಾಗಗಳು · ಪ್ರತಿ ವಿಭಾಗದ ವೈದ್ಯರು ಮತ್ತು ನೇರ ಸರದಿ" : "departments · doctors and live queues by department"}</p></header>
    <section className="hospital-departments">{hospital.departments.map((dep) => {
      const stats = getDepartmentStats(q.patients, dep.id, hospital.id);
      return <article className="hospital-department card" key={dep.id}>
        <div className="department-title"><span className="dept-icon">{dep.icon}</span><div><h2>{departmentLabel(dep.id, kn)}</h2><p>{dep.room} · {stats.waiting} {kn ? "ಕಾಯುತ್ತಿದ್ದಾರೆ" : "waiting"} · ~{stats.waiting * dep.avgMinutes} {kn ? "ನಿಮಿಷ" : "min"}</p></div><Link className="btn-outline" href={"/hospital/" + hospital.id + "/" + dep.id}>{kn ? "ಸರದಿ ನೋಡಿ" : "View queue"} →</Link></div>
        <div className="doctor-list">{dep.doctors.map((doc) => {
          const status = effectiveDoctorStatus(doc);
          const timings = doc.timings.map((slot) => `${formatSlot(slot.from)} – ${formatSlot(slot.to)}`).join(" · ");
          const unavailable = status === "Absent" || status === "Not in session";
          return <div className="doctor-card" key={doc.id}><div className="doctor-avatar">✚</div><div className="doctor-info"><b>{tField(doc, "name", kn ? "kn" : "en")}</b><span>{doctorSpecializationLabel(doc, kn ? "kn" : "en")}</span><span className={"doctor-status " + (status === "Present" ? "present" : status === "Absent" ? "absent" : status === "On leave" ? "on-leave" : "out-session")}>{statusText(status)}</span><small>{kn ? "ಸಮಾಲೋಚನೆ" : "Consultation"}: {timings}</small></div><Link className="btn-primary" aria-disabled={unavailable} tabIndex={unavailable ? -1 : 0} href={unavailable ? "#" : "/book?hospitalId=" + hospital.id + "&departmentId=" + dep.id + "&doctorId=" + doc.id}>{kn ? "ಟೋಕನ್ ಬುಕ್" : "Book token"}</Link></div>;
        })}</div>
      </article>;
    })}</section>
  </main></Layout>;
}
