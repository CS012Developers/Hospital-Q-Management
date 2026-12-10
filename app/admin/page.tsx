"use client";
import { useEffect, useState } from "react";
import { Layout } from "@/components/Shell";
import { useQueue } from "@/components/QueueContext";
import { queueOrder } from "@/lib/eta";
import { initialState, removeDoctorRecord, saveDoctorRecord, setStatus } from "@/lib/api";
import { departmentLabel, doctorSpecializationLabel, effectiveDoctorStatus, priorityLabel, queueStatusLabel } from "@/lib/hospital-labels";
import type { DepartmentId, Doctor, DoctorStatus } from "@/lib/types";
import { formatSlot, localDateInputValue, localTimeInputValue } from "@/lib/time";
import { tField } from "@/lib/hospital-labels";

export default function AdminPage() {
  const q = useQueue(), hospital = q.hospitals.find((h) => h.id === q.currentUser?.hospitalId) ?? q.hospitals[0] ?? initialState.hospitals[0], kn = q.language === "kn";
  const [deptId, setDeptId] = useState<DepartmentId>("GM"), [editingDoctor, setEditingDoctor] = useState("");
  const [doctorName, setDoctorName] = useState(""), [doctorNameKn, setDoctorNameKn] = useState(""), [specialization, setSpecialization] = useState(""), [specializationKn, setSpecializationKn] = useState(""), [doctorStatus, setDoctorStatus] = useState<DoctorStatus>("Present");
  const [morningFrom, setMorningFrom] = useState("09:00"), [morningTo, setMorningTo] = useState("13:00"), [eveningFrom, setEveningFrom] = useState("16:00"), [eveningTo, setEveningTo] = useState("18:00");
  const [staffName, setStaffName] = useState(""), [staffUsername, setStaffUsername] = useState(""), [staffPassword, setStaffPassword] = useState(""), [staffDepartment, setStaffDepartment] = useState<DepartmentId>("GM"), [staffMessage, setStaffMessage] = useState("");
  const [staffHospital, setStaffHospital] = useState(hospital.id), [editingStaffId, setEditingStaffId] = useState("");
  const [staffRows, setStaffRows] = useState<{ id: string; name: string; username: string; hospital_id: string | null; department_id: string | null; hospitalSlug: string; departmentCode: DepartmentId; active: boolean }[]>([]);
  const [delay, setDelay] = useState(0), [notice, setNotice] = useState("");
  const dept = hospital.departments.find((d) => d.id === deptId) ?? hospital.departments[0];
  const today = localDateInputValue();
  const scoped = q.patients.filter((p) => p.hospitalId === hospital.id && p.departmentId === dept.id && p.date === today);
  const queue = queueOrder(scoped, q.priorityEnabled), current = scoped.find((p) => p.status === "Now serving");
  const waiting = queue.length;
  const update = (id: string, status: "Waiting" | "Now serving" | "Completed" | "Missed") => q.setPatients((ps) => setStatus(ps, id, status));
  const callNext = () => { const next = queue.find((patient) => patient.id !== current?.id); if (next) q.setPatients((patients) => patients.map((patient) => patient.id === current?.id ? { ...patient, status: "Completed" } : patient.id === next.id ? { ...patient, status: "Now serving" } : patient)); };
  async function loadStaff() {
    const response = await fetch("/api/admin/staff", { cache: "no-store" });
    const result = await response.json() as { staff?: typeof staffRows; error?: string };
    if (!response.ok) throw new Error(result.error ?? "Could not load staff accounts.");
    setStaffRows(result.staff ?? []);
  }
  useEffect(() => { void loadStaff().catch((cause) => setStaffMessage(cause instanceof Error ? cause.message : "Could not load staff accounts.")); }, []);
  async function saveDoctor(e: React.FormEvent) {
    e.preventDefault(); if (!doctorName.trim() || !specialization.trim()) return;
    const id = editingDoctor || crypto.randomUUID();
    const value: Doctor = { id, name: doctorName.trim(), nameKn: doctorNameKn.trim(), specialization: specialization.trim(), specializationKn: specializationKn.trim(), status: doctorStatus, timings: [{ from: morningFrom, to: morningTo }, { from: eveningFrom, to: eveningTo }] };
    try {
      await saveDoctorRecord({ hospitalSlug: hospital.id, departmentCode: dept.id, doctor: value });
      await q.refreshData();
      setEditingDoctor(""); setDoctorName(""); setDoctorNameKn(""); setSpecialization(""); setSpecializationKn(""); setDoctorStatus("Present");
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "Could not save doctor.");
    }
  }
  function editDoctor(doc: Doctor) { setEditingDoctor(doc.id); setDoctorName(doc.name); setDoctorNameKn(doc.nameKn ?? ""); setSpecialization(doc.specialization); setSpecializationKn(doc.specializationKn ?? ""); setDoctorStatus(doc.status); setMorningFrom(doc.timings[0]?.from ?? "09:00"); setMorningTo(doc.timings[0]?.to ?? "13:00"); setEveningFrom(doc.timings[1]?.from ?? "16:00"); setEveningTo(doc.timings[1]?.to ?? "18:00"); }
  async function changeDoctorStatus(doc: Doctor, status: DoctorStatus) {
    try { await saveDoctorRecord({ hospitalSlug: hospital.id, departmentCode: dept.id, doctor: { ...doc, status } }); await q.refreshData(); }
    catch (cause) { setNotice(cause instanceof Error ? cause.message : "Could not update doctor."); }
  }
  async function removeDoctor(id: string) {
    try { await removeDoctorRecord(id); await q.refreshData(); }
    catch (cause) { setNotice(cause instanceof Error ? cause.message : "Could not remove doctor."); }
  }
  async function saveStaff(e: React.FormEvent) {
    e.preventDefault(); setStaffMessage("");
    try {
      const response = await fetch("/api/admin/staff", {
        method: editingStaffId ? "PUT" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editingStaffId || undefined, name: staffName, username: staffUsername, password: staffPassword, hospitalSlug: staffHospital, departmentCode: staffDepartment }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) return setStaffMessage(result.error ?? q.t("loginMismatch"));
      await q.refreshData();
      await loadStaff();
      setStaffName(""); setStaffUsername(""); setStaffPassword(""); setEditingStaffId("");
      setStaffMessage(editingStaffId ? "Staff account updated." : "Staff account added.");
    } catch {
      setStaffMessage(kn ? "ಖಾತೆ ರಚಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ." : "Could not create the account. Try again.");
    }
  }
  function editStaff(row: typeof staffRows[number]) {
    setEditingStaffId(row.id); setStaffName(row.name); setStaffUsername(row.username);
    setStaffHospital(row.hospitalSlug || hospital.id);
    setStaffDepartment(row.departmentCode); setStaffPassword("");
  }
  async function staffAction(id: string, action: "activate" | "deactivate" | "reset-password") {
    const password = action === "reset-password" ? window.prompt("Enter a new password (at least 8 characters):") ?? "" : undefined;
    if (action === "reset-password" && !password) return;
    try {
      const response = await fetch("/api/admin/staff", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action, password }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not update staff account.");
      await loadStaff(); setStaffMessage(action === "reset-password" ? "Password reset." : "Staff account updated.");
    } catch (cause) { setStaffMessage(cause instanceof Error ? cause.message : "Could not update staff account."); }
  }
  const label = {
    overview: kn ? "ಇಲಾಖೆಗಳ ಅವಲೋಕನ" : "Department overview", waiting: kn ? "ಕಾಯುತ್ತಿದ್ದಾರೆ" : "Waiting", complete: kn ? "ಪೂರ್ಣಗೊಂಡವರು" : "Completed", noShow: kn ? "ಬರದವರು" : "No-shows",
    total: kn ? "ಇಂದಿನ ರೋಗಿಗಳು" : "Patients today", avgWait: kn ? "ಸರಾಸರಿ ಕಾಯುವಿಕೆ" : "Average wait", schedule: kn ? "ವೈದ್ಯರ ವೇಳಾಪಟ್ಟಿ" : "Doctor schedule", present: kn ? "ಹಾಜರಿದ್ದಾರೆ" : "Present", absent: kn ? "ಗೈರು" : "Absent", leave: kn ? "ರಜೆಯಲ್ಲಿದ್ದಾರೆ" : "On leave", out: kn ? "ಈಗ ಸೇವೆಯಿಲ್ಲ" : "Not in session",
    addDoctor: kn ? "ವೈದ್ಯರನ್ನು ಸೇರಿಸಿ" : "Add doctor", editDoctor: kn ? "ವೈದ್ಯರ ವಿವರ ಬದಲಿಸಿ" : "Edit doctor", save: kn ? "ಉಳಿಸಿ" : "Save doctor", cancel: kn ? "ರದ್ದುಮಾಡಿ" : "Cancel", remove: kn ? "ತೆಗೆದುಹಾಕಿ" : "Remove", spec: kn ? "ತಜ್ಞತೆ" : "Specialization", name: kn ? "ಹೆಸರು" : "Name", timings: kn ? "ಸಮಾಲೋಚನೆ ಸಮಯ" : "Consultation timings", nameKn: q.t("doctorNameKannada"), specKn: q.t("doctorSpecializationKannada"),
    morning: kn ? "ಬೆಳಗಿನ ಅಧಿವೇಶನ" : "Morning session", evening: kn ? "ಸಂಜೆಯ ಅಧಿವೇಶನ" : "Evening session", staff: kn ? "ಸಿಬ್ಬಂದಿ ಖಾತೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ" : "Manage staff accounts", addStaff: kn ? "ಸಿಬ್ಬಂದಿ ಸೇರಿಸಿ" : "Add staff member", user: kn ? "ಬಳಕೆದಾರ ಹೆಸರು" : "Username", password: kn ? "ಪಾಸ್‌ವರ್ಡ್" : "Password", dept: kn ? "ವಿಭಾಗ" : "Department",
  };
  return <Layout><main className="page-wrap admin-page">
    <nav className="breadcrumbs"><b>{tField(hospital, "name", q.language)}</b><span>›</span><b>{kn ? "ನಿರ್ವಾಹಕ ಫಲಕ" : "Admin dashboard"}</b></nav>
    <header className="staff-top"><div><span className="eyebrow">{tField(hospital, "area", q.language)}</span><h1>{kn ? "ಆಸ್ಪತ್ರೆ ನಿರ್ವಹಣೆ" : "Hospital administration"}</h1><p>{kn ? "ವಿಭಾಗಗಳು, ವೈದ್ಯರು, ಸಿಬ್ಬಂದಿ ಮತ್ತು ನೇರ ಸರದಿಗಳನ್ನು ನಿರ್ವಹಿಸಿ." : "Manage departments, doctors, staff and live queues."}</p></div></header>
    <section className="admin-overview"><h2>{label.overview}</h2><div className="admin-dept-grid">{hospital.departments.map((d) => { const ps = q.patients.filter((p) => p.hospitalId === hospital.id && p.departmentId === d.id && p.date === today); const active = ps.filter((p) => ["Waiting", "Booked", "Your turn soon"].includes(p.status)).length; const noShows = ps.filter((p) => p.status === "Missed").length; const avg = ps.filter((p) => p.actualWait !== undefined); const avgWait = avg.length ? Math.round(avg.reduce((n, p) => n + (p.actualWait ?? 0), 0) / avg.length) : d.avgMinutes * active; return <article className="stat-card" key={d.id}><b>{departmentLabel(d.id, kn)}</b><span>{label.total}: {ps.length}</span><span>{label.waiting}: {active}</span><span>{label.avgWait}: ~{avgWait} {kn ? "ನಿ" : "min"}</span><span>{label.noShow}: {noShows}</span></article>; })}</div></section>
    <section className="admin-panel card"><div className="admin-section-heading"><div><h2>{kn ? "ವಿಭಾಗದ ಸರದಿ ಮತ್ತು ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು" : "Department queue and appointments"}</h2><p>{tField(hospital, "name", q.language)}</p></div><label>{label.dept}<select value={deptId} onChange={(e) => setDeptId(e.target.value as DepartmentId)}>{hospital.departments.map((d) => <option key={d.id} value={d.id}>{departmentLabel(d.id, kn)}</option>)}</select></label></div>
      <div className="admin-quick-stats"><span>{label.waiting}<b>{waiting}</b></span><span>{label.complete}<b>{scoped.filter((p) => p.status === "Completed").length}</b></span><span>{label.noShow}<b>{scoped.filter((p) => p.status === "Missed").length}</b></span><span>{kn ? "ಸರಾಸರಿ ಸಮಾಲೋಚನೆ" : "Avg. consultation"}<b>~{dept.avgMinutes} {kn ? "ನಿ" : "min"}</b></span></div>
      <div className="department-now admin-now"><div><span className="eyebrow">{kn ? "ಈಗ ಸೇವೆ" : "NOW SERVING"} · {dept.room}</span><h2>{current?.token ?? "—"} <small>{current?.name ?? (kn ? "ಯಾರೂ ಇಲ್ಲ" : "No patient in consultation")}</small></h2></div><div className="queue-actions"><button className="btn-primary" onClick={callNext}>{q.t("callNext")}</button><button className="btn-outline" disabled={!current} onClick={() => current && update(current.id, "Completed")}>{q.t("complete")}</button><button className="btn-outline" disabled={!current} onClick={() => current && update(current.id, "Missed")}>{q.t("noShow")}</button><button className="btn-outline" onClick={() => { const name = window.prompt(kn ? "ರೋಗಿಯ ಹೆಸರು" : "Patient name"); if (!name) return; const phone = window.prompt(kn ? "ದೂರವಾಣಿ ಸಂಖ್ಯೆ" : "Phone number") || ""; const doctorId = dept.doctors.find((d) => d.status === "Present")?.id ?? ""; const count = q.patients.filter((p) => p.hospitalId === hospital.id && p.departmentId === dept.id).length + 1; q.setPatients((ps) => [{ id: "p" + Date.now(), hospitalId: hospital.id, departmentId: dept.id, department: dept.id, doctorId, token: dept.id + "-" + String(count).padStart(3, "0"), name, phone, age: 30, date: localDateInputValue(), time: localTimeInputValue(), priority: "None", status: "Waiting", arrival: Date.now(), travel: 0, delay: 0, predictedWait: waiting * dept.avgMinutes, source: "Walk-in" }, ...ps]); }}>{kn ? "＋ ನೇರ ರೋಗಿ" : "＋ Add walk-in"}</button></div></div>
      <div className="delay-controls admin-delay"><label>{kn ? "ಹೆಚ್ಚುವರಿ ವಿಳಂಬ (ನಿಮಿಷ)" : "Extra delay (min)"}<input type="number" min="0" value={delay} onChange={(e) => setDelay(+e.target.value)} /></label><button className="btn-outline" onClick={() => q.setPatients((ps) => ps.map((p) => p.hospitalId === hospital.id && p.departmentId === dept.id && p.date === today ? { ...p, delay } : p))}>{kn ? "ವಿಳಂಬ ಅನ್ವಯಿಸಿ" : "Apply delay"}</button></div>
      <div className="table-scroll"><table className="queue-table"><thead><tr><th>{q.t("queue")}</th><th>{q.t("patient")}</th><th>{q.t("phone")}</th><th>{q.t("priorityShort")}</th><th>{kn ? "ವೈದ್ಯರು" : "Doctor"}</th><th>{q.t("arrival")}</th><th>{q.t("status")}</th><th>{q.t("action")}</th></tr></thead><tbody>{scoped.filter((p) => !["Completed", "Missed"].includes(p.status)).map((p) => <tr key={p.id}><td data-label={q.t("queue")}><b>{p.token}</b></td><td data-label={q.t("patient")}>{p.name}</td><td data-label={q.t("phone")}>{p.phone}</td><td data-label={q.t("priorityShort")}><span className={p.priority === "None" ? "tag neutral" : "tag priority"}>{priorityLabel(p.priority, kn)}</span></td><td data-label={kn ? "ವೈದ್ಯರು" : "Doctor"}>{dept.doctors.find((d) => d.id === p.doctorId)?.name ?? "—"}</td><td data-label={q.t("arrival")}>{formatSlot(p.time)}</td><td data-label={q.t("status")}>{queueStatusLabel(p.status, kn)}</td><td data-label={q.t("action")}><button className="table-action" onClick={() => { if (current && current.id !== p.id) update(current.id, "Waiting"); update(p.id, "Now serving"); }}>{kn ? "ಪ್ರಾರಂಭಿಸಿ" : "Start"}</button></td></tr>)}</tbody></table></div>
    </section>
    <section className="admin-panel card"><div className="admin-section-heading"><div><h2>{label.schedule}</h2><p>{departmentLabel(dept.id, kn)}</p></div></div>{dept.doctors.map((doc) => { const status = effectiveDoctorStatus(doc); return <div className="staff-doctor-row" key={doc.id}><b>{tField(doc, "name", q.language)}</b><span>{doctorSpecializationLabel(doc, q.language)}</span><small>{doc.timings.map((t) => t.from + "–" + t.to).join(" · ")}</small><span className={"doctor-status " + (status === "Present" ? "present" : status === "Absent" ? "absent" : status === "On leave" ? "on-leave" : "out-session")}>{kn ? (status === "Present" ? label.present : status === "Absent" ? label.absent : status === "On leave" ? label.leave : label.out) : status}</span><button className="btn-outline" onClick={() => editDoctor(doc)}>{kn ? "ಬದಲಿಸಿ" : "Edit"}</button><button className="btn-outline danger-outline" onClick={() => removeDoctor(doc.id)}>{label.remove}</button><select value={doc.status} aria-label={(kn ? "ಸ್ಥಿತಿ: " : "Status: ") + tField(doc, "name", q.language)} onChange={(event) => void changeDoctorStatus(doc, event.target.value as DoctorStatus)}><option value="Present">{label.present}</option><option value="Absent">{label.absent}</option><option value="On leave">{label.leave}</option></select></div>; })}
      <form className="admin-form" onSubmit={saveDoctor}><h3>{editingDoctor ? label.editDoctor : label.addDoctor}</h3><label>{label.name}<input value={doctorName} onChange={(e) => setDoctorName(e.target.value)} required /></label><label>{label.nameKn}<input value={doctorNameKn} onChange={(e) => setDoctorNameKn(e.target.value)} /></label><label>{label.spec}<input value={specialization} onChange={(e) => setSpecialization(e.target.value)} required /></label><label>{label.specKn}<input value={specializationKn} onChange={(e) => setSpecializationKn(e.target.value)} /></label><label>{q.t("status")}<select value={doctorStatus} onChange={(e) => setDoctorStatus(e.target.value as DoctorStatus)}><option value="Present">{label.present}</option><option value="Absent">{label.absent}</option><option value="On leave">{label.leave}</option></select></label><fieldset><legend>{label.morning}</legend><input type="time" value={morningFrom} onChange={(e) => setMorningFrom(e.target.value)} /><input type="time" value={morningTo} onChange={(e) => setMorningTo(e.target.value)} /></fieldset><fieldset><legend>{label.evening}</legend><input type="time" value={eveningFrom} onChange={(e) => setEveningFrom(e.target.value)} /><input type="time" value={eveningTo} onChange={(e) => setEveningTo(e.target.value)} /></fieldset><div className="admin-form-actions"><button className="btn-primary">{label.save}</button>{editingDoctor && <button type="button" className="btn-outline" onClick={() => { setEditingDoctor(""); setDoctorName(""); setSpecialization(""); }}>{label.cancel}</button>}</div></form>
    </section>
    <section className="admin-panel card"><div className="admin-section-heading"><div><h2>{kn ? "ಸಿಬ್ಬಂದಿ ನಿರ್ವಹಣೆ" : "Manage staff"}</h2><p>{kn ? "ಖಾತೆಗಳನ್ನು ರಚಿಸಿ, ತಿದ್ದುಪಡಿ ಮಾಡಿ ಮತ್ತು ನಿಷ್ಕ್ರಿಯಗೊಳಿಸಿ." : "Create, edit, deactivate accounts and reset passwords."}</p></div></div><form className="admin-form staff-account-form" onSubmit={saveStaff}><label>{label.name}<input value={staffName} onChange={(e) => setStaffName(e.target.value)} required /></label><label>{label.user}<input value={staffUsername} onChange={(e) => setStaffUsername(e.target.value)} required /></label>{!editingStaffId && <label>{label.password}<input type="password" minLength={8} value={staffPassword} onChange={(e) => setStaffPassword(e.target.value)} required /></label>}<label>{kn ? "ಆಸ್ಪತ್ರೆ" : "Hospital"}<select value={staffHospital} onChange={(e) => { setStaffHospital(e.target.value); setStaffDepartment("GM"); }}>{q.hospitals.map((item) => <option key={item.id} value={item.id}>{tField(item, "name", q.language)}</option>)}</select></label><label>{label.dept}<select value={staffDepartment} onChange={(e) => setStaffDepartment(e.target.value as DepartmentId)}>{(q.hospitals.find((item) => item.id === staffHospital)?.departments ?? hospital.departments).map((d) => <option key={d.id} value={d.id}>{departmentLabel(d.id, kn)}</option>)}</select></label><button className="btn-primary">{editingStaffId ? (kn ? "ಬದಲಾವಣೆ ಉಳಿಸಿ" : "Save changes") : label.addStaff}</button>{editingStaffId && <button type="button" className="btn-outline" onClick={() => { setEditingStaffId(""); setStaffName(""); setStaffUsername(""); setStaffPassword(""); }}>{kn ? "ರದ್ದುಮಾಡಿ" : "Cancel edit"}</button>}</form>{staffMessage && <p className="login-hint">{staffMessage}</p>}<div className="admin-staff-list">{staffRows.map((row) => { const assignedHospital = q.hospitals.find((item) => item.id === row.hospitalSlug); const assignedDepartment = assignedHospital?.departments.find((d) => d.id === row.departmentCode); return <div key={row.id}><b>{row.name}</b><span>{row.username}</span><span>{assignedHospital ? tField(assignedHospital, "name", q.language) : "—"} · {assignedDepartment ? departmentLabel(assignedDepartment.id, kn) : "—"}</span><span>{row.active ? (kn ? "ಸಕ್ರಿಯ" : "Active") : (kn ? "ನಿಷ್ಕ್ರಿಯ" : "Inactive")}</span><button type="button" className="btn-outline" onClick={() => editStaff(row)}>{kn ? "ತಿದ್ದುಪಡಿ" : "Edit"}</button><button type="button" className="btn-outline" onClick={() => void staffAction(row.id, "reset-password")}>{kn ? "ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸಿ" : "Reset password"}</button><button type="button" className="btn-outline" onClick={() => void staffAction(row.id, row.active ? "deactivate" : "activate")}>{row.active ? (kn ? "ನಿಷ್ಕ್ರಿಯಗೊಳಿಸಿ" : "Deactivate") : (kn ? "ಸಕ್ರಿಯಗೊಳಿಸಿ" : "Activate")}</button></div>; })}</div></section>
    {notice && <div className="toast">{notice}</div>}
  </main></Layout>;
}
