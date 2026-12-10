"use client";
import { useState } from "react";
import Link from "next/link";
import { Layout, StaffNav } from "@/components/Shell";
import { useQueue } from "@/components/QueueContext";
import { departments, departmentById } from "@/lib/data";
import { initialState, saveDoctorRecord, setStatus } from "@/lib/api";
import { queueOrder } from "@/lib/eta";
import type { DepartmentId, Patient } from "@/lib/types";
import { departmentLabel, doctorSpecializationLabel, effectiveDoctorStatus, priorityLabel, queueStatusLabel, tField } from "@/lib/hospital-labels";
import { formatSlot, localDateInputValue } from "@/lib/time";
export default function Staff() {
  const q = useQueue();
  const logged = q.currentUser?.role === "staff" || q.currentUser?.role === "admin";
  const [hospitalId] = useState(q.currentUser?.hospitalId || "victoria");
  const [dept] = useState<DepartmentId>((q.currentUser?.departmentId ?? "GM") as DepartmentId);
  const [moveTargetDoctor, MT] = useState("");
  const [delay, X] = useState(0);
  const [toast, T] = useState("");
  const hospital = q.hospitals.find((h) => h.id === hospitalId) ?? q.hospitals[0] ?? initialState.hospitals[0];
  const deptInfo = hospital.departments.find((d) => d.id === dept) ?? hospital.departments[0];
  const today = localDateInputValue();
  const appointmentRows = q.patients.filter((p) => p.hospitalId === hospitalId && p.departmentId === dept && p.date === today).sort((a, b) => a.time.localeCompare(b.time));
  const rows = queueOrder(
    q.patients.filter(
      (p) =>
        p.hospitalId === hospitalId && p.departmentId === dept && p.date === today &&
        p.status !== "Completed" &&
        p.status !== "Missed",
    ),
    q.priorityEnabled,
  );
  const current = q.patients.find(
    (p) => p.hospitalId === hospitalId && p.departmentId === dept && p.date === today && p.status === "Now serving",
  );
  const waiting = q.patients.filter((p) =>
    p.hospitalId === hospitalId && p.departmentId === dept && p.date === today && ["Booked", "Waiting", "Your turn soon"].includes(p.status),
  ).length;
  const update = (id: string, s: Patient["status"]) =>
    q.setPatients((ps) => setStatus(ps, id, s));
  async function updateDoctorStatus(doctorId: string, status: "Present" | "Absent" | "On leave") {
    const doctor = deptInfo.doctors.find((item) => item.id === doctorId);
    if (!doctor) return;
    try {
      await saveDoctorRecord({ hospitalSlug: hospitalId, departmentCode: dept, doctor: { ...doctor, status } });
      await q.refreshData();
    } catch {
      T(q.language === "kn" ? "ವೈದ್ಯರ ಸ್ಥಿತಿಯನ್ನು ನವೀಕರಿಸಲಾಗಲಿಲ್ಲ." : "Could not update doctor status.");
    }
  }
  const callNext = () => {
    const next = rows.find((p) => p.id !== current?.id);
    if (next) {
      q.setPatients((patients) => patients.map((patient) =>
        patient.id === current?.id ? { ...patient, status: "Completed" } :
        patient.id === next.id ? { ...patient, status: "Now serving" } : patient,
      ));
      T(`${next.token} called · ${q.gracePeriod}:00 grace period started`);
      setTimeout(() => T(""), 3500);
    }
  };
  if (!logged)
    return (
      <Layout>
        <main className="login-page">
          <section className="login-card">
            <div className="brand-mark">✚</div>
            <span className="eyebrow">HEAL CAMPUS · STAFF PORTAL</span>
            <h1>{q.t("loginTitle")}</h1>
            <p>{q.t("loginSub")}</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                window.location.assign("/login");
              }}
            >
              <label className="field-label">
                {q.t("email")}
                <input
                  type="email"
                  defaultValue="staff@healcampus.org"
                  required
                />
              </label>
              <label className="field-label">
                {q.t("password")}
                <input type="password" defaultValue="carequeue" required />
              </label>
              <button className="btn-primary full-btn">
                {q.t("signIn")} →
              </button>
            </form>
            <Link href="/" className="text-link">
              ← Back to patient home
            </Link>
          </section>
          <div className="login-art">
            <span>✚</span>
            <h2>
              Care runs better
              <br />
              when everyone’s in sync.
            </h2>
            <p>Your clinic at a glance. Your patients in good hands.</p>
          </div>
        </main>
      </Layout>
    );
  return (
    <Layout>
      <main className="staff-layout">
        <StaffNav />
        <section className="staff-main">
          <div className="staff-top">
            <div>
              <span className="eyebrow">SUNDAY · DECEMBER 6, 2026</span>
              <h1>
                Good morning, team <span>✦</span>
              </h1>
              <p>Here’s how your health campus is doing today.</p>
            </div>
            <div className="staff-actions">
              <Link href="/display" className="btn-outline">
                ▣ Display board
              </Link>
              <button
                className="btn-primary"
                onClick={() => {
                  const name = window.prompt();
                  if (name) {
                    const phone = window.prompt() || "";
                    const d = departmentById(dept);
                    q.setPatients((ps) => [
                      {
                        id: "p" + Date.now(),
                        token:
                          dept +
                          "-" +
                          String(
                            ps.filter((p) => p.hospitalId === hospitalId && p.departmentId === dept).length + 1,
                          ).padStart(3, "0"),
                        name,
                        age: 30,
                        phone,
                        department: dept,
                        departmentId: dept,
                        hospitalId,
                        doctorId: deptInfo.doctors.find((d) => d.status === "Present")?.id ?? deptInfo.doctors[0]?.id ?? "",
                        date: localDateInputValue(),
                        time: new Date().toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        }),
                        priority: "None",
                        status: "Waiting",
                        arrival: Date.now(),
                        travel: 0,
                        delay: 0,
                        predictedWait: 15,
                        source: "Walk-in",
                      },
                      ...ps,
                    ]);
                    T("Walk-in added to " + d.name);
                    setTimeout(() => T(""), 3000);
                  }
                }}
              >
                ＋ {q.t("walkin")}
              </button>
            </div>
          </div>
          <p className="staff-scope-lock"><b>{tField(hospital, "name", q.language)}</b> · {departmentLabel(deptInfo.id, q.language === "kn")}</p>
          <div className="overview-grid">
            {[
              [q.t("waitingPatients"), waiting, "↗", "teal"],
              [
                q.t("served"),
                  q.patients.filter((p) => p.hospitalId === hospitalId && p.departmentId === dept && p.date === today && p.status === "Completed").length,
                "✓",
                "green",
              ],
              [q.t("avgConsult"), `${deptInfo.avgMinutes} min`, "◷", "blue"],
              [
                q.t("noShows"),
                  q.patients.filter((p) => p.hospitalId === hospitalId && p.departmentId === dept && p.date === today && p.status === "Missed").length,
                "⊘",
                "amber",
              ],
              [
                q.t("currentDelay"),
                `${Math.max(0, ...q.patients.filter((p) => p.hospitalId === hospitalId && p.departmentId === dept && p.date === today).map((p) => p.delay))} min`,
                "◴",
                "rose",
              ],
            ].map(([a, b, c, d]) => (
              <article className="stat-card" key={String(a)}>
                <span className={`stat-icon ${d}`}>{c}</span>
                <small>{a}</small>
                <b>{b}</b>
              </article>
            ))}
          </div>
          <div className="staff-controls">
            <section className="staff-doctor-controls"><h2>{q.language === "kn" ? "ವೈದ್ಯರ ಸ್ಥಿತಿ" : "Doctor availability"}</h2>{deptInfo.doctors.map((doctor) => <div className="staff-doctor-row" key={doctor.id}><b>{tField(doctor, "name", q.language)}</b><span>{doctorSpecializationLabel(doctor, q.language)}</span><select aria-label={(q.language === "kn" ? "ಸ್ಥಿತಿ: " : "Status for ") + tField(doctor, "name", q.language)} value={doctor.status} onChange={(event) => void updateDoctorStatus(doctor.id, event.target.value as "Present" | "Absent" | "On leave")}><option value="Present">{q.language === "kn" ? "ಹಾಜರಿದ್ದಾರೆ" : "Present"}</option><option value="Absent">{q.language === "kn" ? "ಗೈರು" : "Absent"}</option><option value="On leave">{q.language === "kn" ? "ರಜೆಯಲ್ಲಿದ್ದಾರೆ" : "On leave"}</option></select>{doctor.status === "Absent" && deptInfo.doctors.some((d) => d.id !== doctor.id && d.status === "Present") && <><select value={moveTargetDoctor} onChange={(e) => MT(e.target.value)} aria-label={q.language === "kn" ? "ವೈದ್ಯರಿಗೆ ರೋಗಿಗಳನ್ನು ವರ್ಗಾಯಿಸಿ" : "Move patients to doctor"}>{deptInfo.doctors.filter((d) => d.id !== doctor.id && d.status === "Present").map((d) => <option key={d.id} value={d.id}>{tField(d, "name", q.language)}</option>)}</select><button className="btn-outline" onClick={() => { const target = moveTargetDoctor || deptInfo.doctors.find((d) => d.id !== doctor.id && d.status === "Present")?.id; if (target) q.setPatients((ps) => ps.map((p) => p.hospitalId === hospitalId && p.departmentId === dept && p.doctorId === doctor.id && ["Booked", "Waiting", "Your turn soon"].includes(p.status) ? { ...p, doctorId: target } : p)); }}>{q.language === "kn" ? "ಕಾಯುವ ರೋಗಿಗಳನ್ನು ವರ್ಗಾಯಿಸಿ" : "Move waiting patients"}</button></>}</div>)}</section>
            <section className="staff-doctor-schedule"><h2>{q.language === "kn" ? "ಇಂದಿನ ವೈದ್ಯರ ವೇಳಾಪಟ್ಟಿ" : "Today’s doctor schedule"}</h2>{deptInfo.doctors.map((doctor) => { const status = effectiveDoctorStatus(doctor); return <div key={doctor.id}><b>{tField(doctor, "name", q.language)}</b><span>{doctor.timings.map((slot) => slot.from + "–" + slot.to).join(" · ")}</span><span className={"doctor-status " + (status === "Present" ? "present" : status === "Absent" ? "absent" : status === "On leave" ? "on-leave" : "out-session")}>{q.language === "kn" ? (status === "Present" ? "ಹಾಜರಿದ್ದಾರೆ" : status === "Absent" ? "ಗೈರು" : status === "On leave" ? "ರಜೆಯಲ್ಲಿದ್ದಾರೆ" : "ಈಗ ಸೇವೆಯಿಲ್ಲ") : status}</span></div>; })}</section>
            <div className="department-now">
              <div>
                <span className="eyebrow">
                  NOW SERVING · {departmentById(dept).room}
                </span>
                <h2>
                  {current?.token ?? "—"}{" "}
                  <small>{current?.name ?? "No patient in consultation"}</small>
                </h2>
                <p>
                  {current
                    ? `Called at ${new Date(current.calledAt || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · ${q.gracePeriod}:00 grace period`
                    : "Call the next patient when ready."}
                </p>
              </div>
              <div className="queue-actions">
                <button className="btn-primary" onClick={callNext}>
                  {q.t("callNext")} →
                </button>
                <button
                  className="btn-outline"
                  disabled={!current}
                  onClick={() => current && update(current.id, "Completed")}
                >
                  {q.t("complete")}
                </button>
                <button
                  className="btn-outline"
                  disabled={!current}
                  onClick={() => current && update(current.id, "Missed")}
                >
                  {q.t("noShow")}
                </button>
                <button
                  className="btn-outline"
                  disabled={!current}
                  onClick={() => current && T(`Recalled ${current.token}`)}
                >
                  {q.t("recall")}
                </button>
              </div>
            </div>
            <div className="queue-toolbar">
              <div>
                <h2>
                  {q.t("live")}{" "}
                  <span className="live-chip">
                    <i /> LIVE
                  </span>
                </h2>
                <p>
                  Priority patients are moved forward according to clinic
                  policy.
                </p>
              </div>
              <div className="delay-controls">
                <label>
                  Delay (min)
                  <input
                    type="number"
                    min="0"
                    value={delay}
                    onChange={(e) => X(+e.target.value)}
                  />
                </label>
                <button
                  className="btn-outline"
                  onClick={() => {
                    q.setPatients((ps) =>
                      ps.map((p) =>
                        p.hospitalId === hospitalId && p.departmentId === dept ? { ...p, delay } : p,
                      ),
                    );
                    T(`Patients notified: ${delay} min delay`);
                  }}
                >
                  {q.t("applyDelay")}
                </button>
              </div>
            </div>
            <div className="table-scroll">
              <table className="queue-table">
                <thead>
                  <tr>
                    <th>{q.t("queue")}</th>
                    <th>{q.t("patient")}</th>
                    <th>{q.language === "kn" ? "ವೈದ್ಯರು" : "Doctor"}</th>
                    <th>{q.t("priorityShort")}</th>
                    <th>{q.t("arrival")}</th>
                    <th>{q.t("status")}</th>
                    <th>{q.t("action")}</th>
                  </tr>
                </thead>
                <tbody>
                  {appointmentRows.length ? (
                    appointmentRows.map((p) => (
                      <tr key={p.id}>
                        <td data-label={q.t("queue")}>
                          <b>{p.token}</b>
                        </td>
                        <td data-label={q.t("patient")}>
                          <div className="patient-cell">
                            <span className="table-avatar">{p.name[0]}</span>
                            <div>
                              <b>{p.name}</b>
                              <small>
                                {p.age} yrs · {p.phone}
                              </small>
                            </div>
                          </div>
                        </td>
                        <td data-label={q.language === "kn" ? "ವೈದ್ಯರು" : "Doctor"}>
                          {deptInfo.doctors.find((doctor) => doctor.id === p.doctorId)?.name ?? "—"}
                        </td>
                        <td data-label={q.t("priorityShort")}>
                          <span
                            className={
                              p.priority === "None"
                                ? "tag neutral"
                                : "tag priority"
                            }
                          >
                            {priorityLabel(p.priority, q.language === "kn")}
                          </span>
                        </td>
                        <td data-label={q.t("arrival")}>{formatSlot(p.time)}</td>
                        <td data-label={q.t("status")}>
                          <span
                            className={
                              p.status === "Now serving"
                                ? "status-pill serving"
                                : "status-pill"
                            }
                          >
                            {queueStatusLabel(p.status, q.language === "kn")}
                          </span>
                        </td>
                        <td data-label={q.t("action")}>
                          {p.status === "Now serving" ? (
                            <button
                              className="table-action"
                              onClick={() => update(p.id, "Completed")}
                            >
                              {q.t("complete")}
                            </button>
                          ) : ["Booked", "Waiting", "Your turn soon"].includes(p.status) ? (
                            <button
                              className="table-action"
                              onClick={() => {
                                q.setPatients((patients) => patients.map((patient) =>
                                  patient.id === current?.id ? { ...patient, status: "Waiting" } :
                                  patient.id === p.id ? { ...patient, status: "Now serving" } : patient,
                                ));
                              }}
                            >
                              {q.language === "kn" ? "ಪ್ರಾರಂಭಿಸಿ" : "Start"}
                            </button>
                          ) : <button className="table-action" disabled>—</button>}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="empty-state">
                        Queue is clear ✦
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="staff-bottom">
              <span>
                Showing {rows.length} patients · {waiting} waiting
              </span>
              <span>Last updated just now</span>
            </div>
          </div>
        </section>
        {toast && <div className="toast">✓ &nbsp;{toast}</div>}
      </main>
    </Layout>
  );
}
