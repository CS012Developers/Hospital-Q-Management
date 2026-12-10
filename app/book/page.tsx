"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Layout } from "@/components/Shell";
import { useQueue } from "@/components/QueueContext";
import { createAppointment as saveAppointment } from "@/lib/api";
import { formatSlot, localDateInputValue } from "@/lib/time";
import { departments } from "@/lib/data";
import type { DepartmentId, Patient, Priority } from "@/lib/types";
import { departmentLabel } from "@/lib/hospital-labels";
import { effectiveDoctorStatus } from "@/lib/hospital-labels";
import { tField } from "@/lib/hospital-labels";
export default function Book() {
  const { t, patients, language, hospitals, currentUser, refreshData } =
    useQueue();
  const [step, S] = useState(0),
    [done, D] = useState<Patient | null>(null),
    [form, F] = useState({
      department: "GM" as DepartmentId,
      hospitalId: "victoria",
      doctorId: "victoria-gm-1",
      date: localDateInputValue(),
      time: "10:00",
      name: currentUser?.name ?? "",
      age: 30,
      phone: currentUser?.phone ?? "",
      priority: "None" as Priority,
      travel: 20,
    });
  const [error, setError] = useState("");
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hospitalId = params.get("hospitalId"),
      departmentId = params.get("departmentId"),
      doctorId = params.get("doctorId");
    if (hospitalId && departmentId)
      F((f) => ({
        ...f,
        hospitalId,
        department: departmentId as DepartmentId,
        doctorId: doctorId ?? "",
      }));
  }, []);
  const put = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    F((current) => ({ ...current, [key]: value }));
  const hospital =
    hospitals.find((h) => h.id === form.hospitalId) ?? hospitals[0];
  const availableDepartments = hospital?.departments ?? departments;
  const dep =
    availableDepartments.find((d) => d.id === form.department) ??
    availableDepartments[0];
  const selectedDoctor = dep?.doctors.find((d) => d.id === form.doctorId);
  const selectedDoctorStatus = selectedDoctor
    ? effectiveDoctorStatus(selectedDoctor)
    : "Absent";
  // A future appointment may be booked outside the doctor's current session.
  // Only an explicitly absent doctor should block confirmation.
  const doctorUnavailable = selectedDoctorStatus === "Absent";
  const peopleWaiting = patients.filter(
    (patient) =>
      patient.hospitalId === form.hospitalId &&
      patient.departmentId === form.department &&
      !["Completed", "Missed"].includes(patient.status),
  ).length;
  const priorityChoices: [Priority, string, string][] = [
    ["None", "🙂", language === "kn" ? "ವಿಶೇಷ ಆದ್ಯತೆ ಇಲ್ಲ" : "No special priority"],
    ["Elderly (60+)", "🧓", language === "kn" ? "60 ವರ್ಷ ಅಥವಾ ಹೆಚ್ಚು" : "Age 60 or above"],
    ["Pregnant woman", "🤰", language === "kn" ? "ಗರ್ಭಿಣಿಯರು" : "Pregnancy"],
    ["Special needs", "♿", language === "kn" ? "ವಿಶೇಷ ನೆರವು" : "Accessibility support"],
  ];
  const steps = [t("department"), t("dateTime"), t("details"), t("travel")];
  const confirm = async () => {
    setError("");
    try {
      const token = await saveAppointment({
        hospitalSlug: form.hospitalId, departmentCode: form.department, doctorId: form.doctorId,
        date: form.date, time: form.time, priority: form.priority, travel: form.travel, age: form.age,
        name: currentUser?.name ?? form.name, phone: currentUser?.phone ?? form.phone,
      });
      const p: Patient = {
        id: token, token, name: currentUser?.name ?? form.name, phone: currentUser?.phone ?? form.phone,
        age: form.age, department: form.department, hospitalId: form.hospitalId, departmentId: form.department,
        doctorId: form.doctorId, time: form.time, date: form.date, priority: form.priority,
        status: "Waiting", arrival: Date.now(), travel: form.travel, delay: 0, predictedWait: 0, source: "Appointment",
      };
      await refreshData();
      D(p);
      S(4);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not book this appointment.");
    }
  };
  return (
    <Layout>
      <main className="page-wrap">
        <div className="page-heading">
          <div>
            <span className="eyebrow">{t("bookingEyebrow")}</span>
            <h1>{done ? t("confirm") : t("bookTitle")}</h1>
            <p>{done ? t("visitUpdate") : t("bookSub")}</p>
          </div>
          <span className="secure-note">♧ &nbsp;{t("privateInfo")}</span>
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
                <p className="muted">{t("careToday")}</p>
                <div className="department-choices">
                  {availableDepartments.map((d) => (
                    <button
                      key={d.id}
                      onClick={() =>
                        F((f) => ({
                          ...f,
                          department: d.id,
                          doctorId:
                            d.doctors.find(
                              (doctor) => doctor.status === "Present",
                            )?.id ??
                            d.doctors[0]?.id ??
                            "",
                        }))
                      }
                      className={`choice-card ${form.department === d.id ? "selected" : ""}`}
                    >
                      <span className="dept-icon">{d.icon}</span>
                      <span className="choice-text">
                        <b>{departmentLabel(d.id, language === "kn")}</b>
                        <small>
                          {
                            patients.filter(
                              (p) =>
                                p.hospitalId === form.hospitalId &&
                                p.departmentId === d.id &&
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
                <p className="muted">{t("timeWorks")}</p>
                <label className="field-label">
                  {t("dateLabel")}
                  <input
                    type="date"
                    value={form.date}
                    min={localDateInputValue()}
                    onChange={(e) => put("date", e.target.value)}
                  />
                </label>
                <div className="slot-label">{t("availableSlots")}</div>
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
                      {(i === 3 || i === 8) && <small>{t("slotFull")}</small>}
                    </button>
                  ))}
                </div>
              </>
            )}
            {step === 2 && (
              <>
                <h2>{t("details")}</h2>
                <p className="booking-hospital-context">
                  {hospital ? tField(hospital, "name", language) : ""} ·{" "}
                  {departmentLabel(dep.id, language === "kn")}
                  {selectedDoctor ? " · " + tField(selectedDoctor, "name", language) : ""}
                </p>
                {doctorUnavailable && (
                  <div className="doctor-warning" role="alert">
                    ⚠{" "}
                    {language === "kn"
                      ? selectedDoctorStatus === "Absent"
                        ? "ಈ ವೈದ್ಯರು ಗೈರು. ಅದೇ ವಿಭಾಗದ ಬೇರೆ ವೈದ್ಯರನ್ನು ಆಯ್ಕೆಮಾಡಿ."
                        : "ಈ ವೈದ್ಯರು ಈಗ ಸಮಾಲೋಚನೆ ನಡೆಸುತ್ತಿಲ್ಲ."
                      : selectedDoctorStatus === "Absent"
                        ? "This doctor is absent. Please choose another doctor in this department."
                        : "This doctor is not in session right now."}
                  </div>
                )}
                <p className="muted">{t("careEssentials")}</p>
                <div className="form-grid">
                  <label className="field-label full">
                    {t("name")}
                    <input
                      value={form.name}
                      readOnly={!!currentUser}
                      onChange={(e) => put("name", e.target.value)}
                      placeholder={t("namePlaceholder")}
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
                      readOnly={!!currentUser}
                      onChange={(e) => put("phone", e.target.value)}
                      placeholder={t("phonePlaceholder")}
                    />
                  </label>
                  <fieldset className="priority-field full">
                    <legend>{t("priority")}</legend>
                    <div className="priority-options">
                      {priorityChoices.map(([value, icon, label]) => (
                        <button
                          type="button"
                          key={value}
                          className={
                            form.priority === value
                              ? "priority-choice selected"
                              : "priority-choice"
                          }
                          aria-pressed={form.priority === value}
                          onClick={() => put("priority", value)}
                        >
                          <span>{icon}</span>
                          <b>{value}</b>
                          <small>{label}</small>
                        </button>
                      ))}
                    </div>
                  </fieldset>
                </div>
                <div className="policy-note">ⓘ &nbsp;{t("priorityNote")}</div>
              </>
            )}
            {step === 3 && (
              <>
                <h2>{t("travelLabel")}</h2>
                <p className="muted">{t("travelAdvice")}</p>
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
                  <span>{t("nearby")}</span>
                  <span>90+ min</span>
                </div>
                <div className="policy-note">✦ &nbsp;{t("bufferNote")}</div>
              </>
            )}
            {step === 4 && done && (
              <>
                <div className="success-mark">✓</div>
                <h2 className="center">{t("confirm")}</h2>
                <p className="muted center">{t("savedUpdate")}</p>
                <div className="token-ticket">
                  <div className="ticket-top">
                    <span>
                      {dep.icon} &nbsp;
                      {departmentLabel(dep.id, language === "kn")}
                    </span>
                    <span className="status-pill">
                      <i /> {t("waiting")}
                    </span>
                  </div>
                  <div className="token-code">{done.token}</div>
                  <div className="ticket-meta">
                    <span>
                      {t("slot")}
                      <b>
                        {t("todayAt")} · {formatSlot(done.time)}
                      </b>
                    </span>
                    <span>
                      {t("room")}
                      <b>{dep.room}</b>
                    </span>
                  </div>
                  <div className="fake-qr" aria-label="QR code">
                    <span />
                  </div>
                  <small className="muted center">{t("showQr")}</small>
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
                    href={`https://wa.me/?text=${encodeURIComponent(`My CareQueue token is ${done.token} for ${departmentLabel(dep.id, language === "kn")} at ${formatSlot(done.time)}. Track: ${location.origin}/track?token=${done.token}`)}`}
                  >
                    {t("share")} ↗
                  </a>
                </div>
                <Link
                  className="text-link center-link"
                  href={`/track?token=${done.token}`}
                >
                  {t("trackYourToken")} →
                </Link>
              </>
            )}
          </section>
          <aside className="booking-aside">
            <div className="queue-aside-top">
              <span>{t("liveQueue")}</span>
              <span>
                <i /> {t("updated")}
              </span>
            </div>
            <h3>{departmentLabel(dep.id, language === "kn")}</h3>
            <p className="queue-aside-location">Heal Campus · {dep.room}</p>
            <div className="queue-aside-stats">
              <div>
                <strong>{peopleWaiting}</strong>
                <span>{t("peopleWaitingCount")}</span>
              </div>
              <div>
                <strong>~{dep.avgMinutes} min</strong>
                <span>{t("typicalVisitShort")}</span>
              </div>
            </div>
            <div className="queue-aside-tip">
              <span>{t("planArrival")}</span>
              <p>{t("arrivalHelp")}</p>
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
              <button
                className="btn-primary"
                disabled={doctorUnavailable}
                onClick={confirm}
              >
                {t("finish")} &nbsp;→
              </button>
            )}
          </div>
        )}
        {error && <p className="login-error" role="alert">{error}</p>}
      </main>
    </Layout>
  );
}
