"use client";
import { useState } from "react";
import Link from "next/link";
import { Layout } from "@/components/Shell";
import { useQueue } from "@/components/QueueContext";
import { createPatient } from "@/lib/api";
import { departments } from "@/lib/data";
import type { DepartmentId, Patient, Priority } from "@/lib/types";
export default function Book() {
  const { t, patients, setPatients } = useQueue();
  const [step, S] = useState(0),
    [done, D] = useState<Patient | null>(null),
    [form, F] = useState({
      department: "GM" as DepartmentId,
      date: new Date().toISOString().slice(0, 10),
      time: "10:00",
      name: "",
      age: 30,
      phone: "",
      priority: "None" as Priority,
      travel: 20,
    });
  const put = (k: string, v: any) => F((f) => ({ ...f, [k]: v }));
  const dep = departments.find((d) => d.id === form.department)!;
  const peopleWaiting = patients.filter(
    (patient) =>
      patient.department === form.department && patient.status !== "Completed",
  ).length;
  const steps = [t("department"), t("dateTime"), t("details"), t("travel")];
  const confirm = () => {
    const p = createPatient(form, patients);
    setPatients((ps) => [...ps, p]);
    D(p);
    S(4);
  };
  return (
    <Layout>
      <main className="page-wrap">
        <div className="page-heading">
          <div>
            <span className="eyebrow">YOUR VISIT, YOUR WAY</span>
            <h1>{done ? t("confirm") : t("bookTitle")}</h1>
            <p>
              {done
                ? "We’ll keep you posted as your turn gets closer."
                : t("bookSub")}
            </p>
          </div>
          <span className="secure-note">
            ♧ &nbsp;Your information is private
          </span>
        </div>
        {!done && (
          <div className="stepper">
            {steps.map((x, i) => (
              <div className={i <= step ? "step active" : "step"} key={x}>
                <span>{i < step ? "✓" : i + 1}</span>
                <small>{x}</small>
              </div>
            ))}
          </div>
        )}
        <div className="booking-layout">
          <section className="card booking-main">
            {step === 0 && (
              <>
                <h2>{t("department")}</h2>
                <p className="muted">Choose the kind of care you need today.</p>
                <div className="department-choices">
                  {departments.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => put("department", d.id)}
                      className={`choice-card ${form.department === d.id ? "selected" : ""}`}
                    >
                      <span className="dept-icon">{d.icon}</span>
                      <span className="choice-text">
                        <b>{d.name}</b>
                        <small>
                          {
                            patients.filter(
                              (p) =>
                                p.department === d.id &&
                                p.status !== "Completed",
                            ).length
                          }{" "}
                          in queue · ~{d.avgMinutes} min / visit
                        </small>
                      </span>
                      <span className="radio-mark">
                        {form.department === d.id ? "✓" : ""}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
            {step === 1 && (
              <>
                <h2>{t("dateTime")}</h2>
                <p className="muted">A time that works for you.</p>
                <label className="field-label">
                  Date
                  <input
                    type="date"
                    value={form.date}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => put("date", e.target.value)}
                  />
                </label>
                <div className="slot-label">Available appointment slots</div>
                <div className="slot-grid">
                  {[
                    "09:00",
                    "09:30",
                    "10:00",
                    "10:30",
                    "11:00",
                    "11:30",
                    "12:00",
                    "13:00",
                    "14:00",
                    "14:30",
                    "15:00",
                    "15:30",
                  ].map((x, i) => (
                    <button
                      key={x}
                      disabled={i === 3 || i === 8}
                      onClick={() => put("time", x)}
                      className={form.time === x ? "slot active" : "slot"}
                    >
                      {x}
                      {(i === 3 || i === 8) && <small>Full</small>}
                    </button>
                  ))}
                </div>
              </>
            )}
            {step === 2 && (
              <>
                <h2>{t("details")}</h2>
                <p className="muted">
                  Just the essentials so we can get you checked in.
                </p>
                <div className="form-grid">
                  <label className="field-label full">
                    {t("name")}
                    <input
                      value={form.name}
                      onChange={(e) => put("name", e.target.value)}
                      placeholder="e.g. Ananya Rao"
                    />
                  </label>
                  <label className="field-label">
                    {t("age")}
                    <input
                      type="number"
                      min="1"
                      max="120"
                      value={form.age}
                      onChange={(e) => put("age", +e.target.value)}
                    />
                  </label>
                  <label className="field-label">
                    {t("phone")}
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => put("phone", e.target.value)}
                      placeholder="10-digit number"
                    />
                  </label>
                  <label className="field-label full">
                    {t("priority")}
                    <select
                      value={form.priority}
                      onChange={(e) => put("priority", e.target.value)}
                    >
                      <option>None</option>
                      <option>Elderly (60+)</option>
                      <option>Pregnant woman</option>
                      <option>Special needs</option>
                    </select>
                  </label>
                </div>
                <div className="policy-note">ⓘ &nbsp;{t("priorityNote")}</div>
              </>
            )}
            {step === 3 && (
              <>
                <h2>{t("travelLabel")}</h2>
                <p className="muted">
                  We’ll use this to tell you when to leave home.
                </p>
                <div className="travel-counter">
                  <button
                    onClick={() => put("travel", Math.max(0, form.travel - 5))}
                  >
                    −
                  </button>
                  <strong>
                    {form.travel}
                    <small> {t("minutes")}</small>
                  </strong>
                  <button onClick={() => put("travel", form.travel + 5)}>
                    +
                  </button>
                </div>
                <input
                  aria-label="Travel time in minutes"
                  className="range"
                  type="range"
                  min="0"
                  max="90"
                  step="5"
                  value={form.travel}
                  onChange={(e) => put("travel", +e.target.value)}
                />
                <div className="range-labels">
                  <span>Nearby</span>
                  <span>90+ min</span>
                </div>
                <div className="policy-note">
                  ✦ &nbsp;Your leave-home reminder includes a 10-minute buffer.
                </div>
              </>
            )}
            {step === 4 && done && (
              <>
                <div className="success-mark">✓</div>
                <h2 className="center">{t("confirm")}</h2>
                <p className="muted center">
                  Your place is saved. We’ll update you if anything changes.
                </p>
                <div className="token-ticket">
                  <div className="ticket-top">
                    <span>
                      {dep.icon} &nbsp;{dep.name}
                    </span>
                    <span className="status-pill">
                      <i /> {t("waiting")}
                    </span>
                  </div>
                  <div className="token-code">{done.token}</div>
                  <div className="ticket-meta">
                    <span>
                      {t("slot")}
                      <b>Today · {done.time}</b>
                    </span>
                    <span>
                      Room<b>{dep.room}</b>
                    </span>
                  </div>
                  <div className="fake-qr" aria-label="QR code">
                    <span />
                  </div>
                  <small className="muted center">
                    Show this QR code when you arrive
                  </small>
                </div>
                <div className="ticket-actions">
                  <a
                    className="btn-outline"
                    href={`data:text/calendar;charset=utf8,BEGIN:VCALENDAR%0AVERSION:2.0%0ABEGIN:VEVENT%0ASUMMARY:CareQueue ${done.token}%0ADTSTART:${done.date.replaceAll("-", "")}T${done.time.replace(":", "")}00%0AEND:VEVENT%0AEND:VCALENDAR`}
                    download={`${done.token}.ics`}
                  >
                    {t("addCalendar")}
                  </a>
                  <a
                    className="btn-primary"
                    target="_blank"
                    href={`https://wa.me/?text=${encodeURIComponent(`My CareQueue token is ${done.token} for ${dep.name} at ${done.time}. Track: ${location.origin}/track?token=${done.token}`)}`}
                  >
                    {t("share")} ↗
                  </a>
                </div>
                <Link
                  className="text-link center-link"
                  href={`/track?token=${done.token}`}
                >
                  Track your token →
                </Link>
              </>
            )}
          </section>
          <aside className="booking-aside">
            <div className="queue-aside-top">
              <span>LIVE QUEUE</span>
              <span>
                <i /> UPDATED
              </span>
            </div>
            <h3>{dep.name}</h3>
            <p className="queue-aside-location">Heal Campus · {dep.room}</p>
            <div className="queue-aside-stats">
              <div>
                <strong>{peopleWaiting}</strong>
                <span>people waiting</span>
              </div>
              <div>
                <strong>~{dep.avgMinutes} min</strong>
                <span>typical visit</span>
              </div>
            </div>
            <div className="queue-aside-tip">
              <span>PLAN YOUR ARRIVAL</span>
              <p>We’ll help you time your trip as your turn gets closer.</p>
            </div>
          </aside>
        </div>
        {step < 4 && (
          <div className="booking-nav">
            {step > 0 ? (
              <button className="btn-outline" onClick={() => S(step - 1)}>
                ← &nbsp;{t("back")}
              </button>
            ) : (
              <span />
            )}
            <span className="muted">
              {t("step")} {step + 1} of 4
            </span>
            {step < 3 ? (
              <button
                className="btn-primary"
                disabled={step === 2 && (!form.name || form.phone.length < 8)}
                onClick={() => S(step + 1)}
              >
                {t("continue")} &nbsp;→
              </button>
            ) : (
              <button className="btn-primary" onClick={confirm}>
                {t("finish")} &nbsp;→
              </button>
            )}
          </div>
        )}
      </main>
    </Layout>
  );
}
