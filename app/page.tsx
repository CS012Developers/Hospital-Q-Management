"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Layout } from "@/components/Shell";
import { useQueue } from "@/components/QueueContext";
import { getDepartmentStats } from "@/lib/api";
import { estimateWait, formatTime, leaveAt, queueOrder } from "@/lib/eta";
import { departmentLabel, queueStatusLabel } from "@/lib/hospital-labels";
import type { Patient } from "@/lib/types";
export default function Home() {
  const q = useQueue(), [search, setSearch] = useState(""), kn = q.language === "kn";
  const filtered = useMemo(() => q.hospitals.filter((h) => (h.name + " " + h.area).toLowerCase().includes(search.toLowerCase())), [q.hospitals, search]);
  const myPatients = q.patients.filter((p) => p.phone === q.currentUser?.phone);
  const active = myPatients.filter((p) => !["Completed", "Missed", "Rescheduled"].includes(p.status));
  const past = myPatients.filter((p) => ["Completed", "Missed", "Rescheduled"].includes(p.status)).sort((a, b) => b.arrival - a.arrival);
  function timing(patient: Patient) {
    const hospital = q.hospitals.find((h) => h.id === patient.hospitalId), dep = hospital?.departments.find((d) => d.id === patient.departmentId);
    if (!dep) return { ahead: 0, wait: patient.predictedWait, leave: "—", hospital, dep, doctor: undefined };
    const queue = queueOrder(q.patients.filter((p) => p.hospitalId === patient.hospitalId && p.departmentId === patient.departmentId && ["Booked", "Waiting", "Your turn soon"].includes(p.status)), q.priorityEnabled);
    const ahead = Math.max(0, queue.findIndex((p) => p.id === patient.id));
    const wait = estimateWait(ahead, dep, Math.max(0, ...q.patients.filter((p) => p.hospitalId === patient.hospitalId && p.departmentId === patient.departmentId).map((p) => p.delay)));
    const leave = formatTime(leaveAt(new Date(Date.now() + wait * 60000), patient.travel));
    return { ahead, wait, leave, hospital, dep, doctor: dep.doctors.find((d) => d.id === patient.doctorId) };
  }
  return <Layout><main className="hospital-home page-wrap">
    {active.length > 0 && <section className="my-tokens-section" id="my-tokens"><div className="section-heading"><div><span className="eyebrow">{kn ? "ನಿಮ್ಮ ಭೇಟಿಗಳು" : "YOUR VISITS"}</span><h2>{kn ? "ನನ್ನ ಟೋಕನ್‌ಗಳು" : "My tokens"}</h2></div></div><div className="my-token-grid">{active.map((p) => { const x = timing(p); const stats = getDepartmentStats(q.patients, p.departmentId, p.hospitalId); return <article className="my-token-card card" key={p.id}><div className="my-token-top"><span>{x.hospital?.name}</span><span className="status-pill">{queueStatusLabel(p.status, kn)}</span></div><strong className="my-token-number">{p.token}</strong><p>{x.dep ? departmentLabel(x.dep.id, kn) : p.departmentId} · {x.doctor?.name ?? (kn ? "ವೈದ್ಯರನ್ನು ನೇಮಿಸಲಾಗುತ್ತಿದೆ" : "Doctor to be assigned")}</p><div className="my-token-stats"><span>👥 {kn ? "ಮುಂದೆ" : "Ahead"} <b>{x.ahead}</b></span><span>◷ {kn ? "ಕಾಯುವಿಕೆ" : "Wait"} <b>~{x.wait} {kn ? "ನಿ" : "min"}</b></span><span>⌂ {kn ? "ಹೊರಡುವ ಸಮಯ" : "Leave home"} <b>{x.leave}</b></span></div><div className="live-department-mini"><span>{kn ? "ಈಗ ಸೇವೆ" : "Now serving"} <b>{stats.now?.token ?? "—"}</b></span><span>{stats.waiting} {kn ? "ಕಾಯುತ್ತಿದ್ದಾರೆ" : "waiting"}</span></div><div className="my-token-actions"><Link className="btn-outline" href={"/hospital/" + p.hospitalId + "/" + p.departmentId}>{kn ? "ನೇರ ಸರದಿ" : "Live queue"}</Link><button className="btn-primary" onClick={() => document.getElementById("voice-assistant-button")?.click()}>{kn ? "ಧ್ವನಿ ಸಹಾಯಕ" : "Voice assistant"}</button></div></article>; })}</div></section>}
    {active.length === 0 && <section className="my-tokens-section" id="my-tokens"><div className="section-heading"><div><span className="eyebrow">{kn ? "ನಿಮ್ಮ ಭೇಟಿಗಳು" : "YOUR VISITS"}</span><h2>{kn ? "ನನ್ನ ಟೋಕನ್‌ಗಳು" : "My tokens"}</h2></div></div><p className="empty-state">{kn ? "ಇನ್ನೂ ಸಕ್ರಿಯ ಟೋಕನ್ ಇಲ್ಲ. ಆಸ್ಪತ್ರೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ ಟೋಕನ್ ಬುಕ್ ಮಾಡಿ." : "You don’t have an active token yet. Choose a hospital below to book one."}</p></section>}
    {past.length > 0 && <section className="history-section"><h2>{kn ? "ಹಿಂದಿನ ಭೇಟಿಗಳು" : "Booking history"}</h2>{past.map((p) => { const x = timing(p); return <div className="history-row" key={p.id}><b>{p.token}</b><span>{x.hospital?.name} · {x.dep ? departmentLabel(x.dep.id, kn) : p.departmentId}</span><span>{new Date(p.date + "T00:00:00").toLocaleDateString(kn ? "kn-IN" : "en-IN")}</span><span className="tag neutral">{kn ? (p.status === "Completed" ? "ಪೂರ್ಣಗೊಂಡಿದೆ" : p.status === "Missed" ? "ಬರಲಿಲ್ಲ" : "ಮರುನಿಗದಿಯಾಗಿದೆ") : p.status}</span></div>; })}</section>}
    <div className="hospital-intro"><span className="eyebrow">{kn ? "ಬೆಂಗಳೂರು ಆರೋಗ್ಯ ಸೇವೆಗಳು" : "BENGALURU CARE DIRECTORY"}</span><h1>{kn ? "ಆಸ್ಪತ್ರೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ" : "Choose a hospital"}</h1><p>{kn ? "ನಿಮ್ಮ ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆಯಲ್ಲಿ ವೈದ್ಯರು ಮತ್ತು ಸರದಿಯನ್ನು ನೋಡಿ." : "Find a nearby hospital, check doctors and see the live queue."}</p></div>
    <label className="hospital-search">{kn ? "ಆಸ್ಪತ್ರೆ ಹುಡುಕಿ" : "Search hospitals"}<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={kn ? "ಹೆಸರಿನಿಂದ ಹುಡುಕಿ" : "Search by hospital name or area"} /></label>
    <section className="hospital-list">{filtered.map((hospital) => {
      const waiting = hospital.departments.reduce((n, dep) => n + getDepartmentStats(q.patients, dep.id, hospital.id).waiting, 0);
      return <Link className="hospital-card" href={"/hospital/" + hospital.id} key={hospital.id}><span className="hospital-icon">✚</span><div><h2>{hospital.name}</h2><p>⌖ {hospital.area}</p><div className="hospital-card-meta"><span>{hospital.departments.length} {kn ? "ವಿಭಾಗಗಳು" : "departments"}</span><span>{waiting} {kn ? "ಕಾಯುತ್ತಿದ್ದಾರೆ" : "waiting"}</span></div></div><b className="hospital-arrow">→</b></Link>;
    })}{filtered.length === 0 && <p className="empty-state">{kn ? "ಆಸ್ಪತ್ರೆ ಕಂಡುಬಂದಿಲ್ಲ. ಬೇರೆ ಹೆಸರನ್ನು ಹುಡುಕಿ." : "No hospitals found. Try another name."}</p>}</section>
  </main></Layout>;
}
