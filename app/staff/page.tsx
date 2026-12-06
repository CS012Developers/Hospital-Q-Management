"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Layout, StaffNav } from "@/components/Shell";
import { useQueue } from "@/components/QueueContext";
import { departments, departmentById } from "@/lib/data";
import { setStatus } from "@/lib/api";
import { queueOrder } from "@/lib/eta";
import type { DepartmentId, Patient } from "@/lib/types";
export default function Staff() {
  const q = useQueue(),
    [logged, L] = useState(false),
    [dept, D] = useState<DepartmentId>("GM"),
    [delay, X] = useState(0),
    [toast, T] = useState("");
  useEffect(() => {
    if (localStorage.getItem("cq-staff") === "yes") L(true);
  }, []);
  const rows = queueOrder(
    q.patients.filter(
      (p) =>
        p.department === dept &&
        p.status !== "Completed" &&
        p.status !== "Missed",
    ),
    q.priorityEnabled,
  );
  const current = q.patients.find(
    (p) => p.department === dept && p.status === "Now serving",
  );
  const waiting = q.patients.filter((p) =>
    ["Booked", "Waiting", "Your turn soon"].includes(p.status),
  ).length;
  const update = (id: string, s: Patient["status"]) =>
    q.setPatients((ps) => setStatus(ps, id, s));
  const callNext = () => {
    if (current) update(current.id, "Completed");
    const next = rows.find((p) => p.id !== current?.id);
    if (next) {
      update(next.id, "Now serving");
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
                L(true);
                localStorage.setItem("cq-staff", "yes");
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
            <small className="muted">Demo access: any email and password</small>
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
                            ps.filter((p) => p.department === dept).length + 1,
                          ).padStart(3, "0"),
                        name,
                        age: 30,
                        phone,
                        department: dept,
                        date: new Date().toISOString().slice(0, 10),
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
          <div className="overview-grid">
            {[
              [q.t("waitingPatients"), waiting, "↗", "teal"],
              [
                q.t("served"),
                q.patients.filter((p) => p.status === "Completed").length,
                "✓",
                "green",
              ],
              [q.t("avgConsult"), "11 min", "◷", "blue"],
              [
                q.t("noShows"),
                q.patients.filter((p) => p.status === "Missed").length,
                "⊘",
                "amber",
              ],
              [
                q.t("currentDelay"),
                `${Math.max(0, ...q.patients.map((p) => p.delay))} min`,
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
            <div className="tabs">
              {departments.map((d) => (
                <button
                  key={d.id}
                  onClick={() => D(d.id)}
                  className={dept === d.id ? "active" : ""}
                >
                  {d.icon} &nbsp;{d.name}
                </button>
              ))}
            </div>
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
                        p.department === dept ? { ...p, delay } : p,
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
                    <th>{q.t("priorityShort")}</th>
                    <th>{q.t("arrival")}</th>
                    <th>{q.t("status")}</th>
                    <th>{q.t("action")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length ? (
                    rows.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <b>{p.token}</b>
                        </td>
                        <td>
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
                        <td>
                          <span
                            className={
                              p.priority === "None"
                                ? "tag neutral"
                                : "tag priority"
                            }
                          >
                            {p.priority === "None" ? p.source : p.priority}
                          </span>
                        </td>
                        <td>{p.time}</td>
                        <td>
                          <span
                            className={
                              p.status === "Now serving"
                                ? "status-pill serving"
                                : "status-pill"
                            }
                          >
                            {p.status}
                          </span>
                        </td>
                        <td>
                          {p.status === "Now serving" ? (
                            <button
                              className="table-action"
                              onClick={() => update(p.id, "Completed")}
                            >
                              {q.t("complete")}
                            </button>
                          ) : (
                            <button
                              className="table-action"
                              onClick={() => {
                                if (current) update(current.id, "Waiting");
                                update(p.id, "Now serving");
                              }}
                            >
                              {q.t("callNext")}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="empty-state">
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
