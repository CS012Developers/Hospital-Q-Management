"use client";
import { Layout, StaffNav } from "@/components/Shell";
import { useQueue } from "@/components/QueueContext";
import { formatSlot } from "@/lib/time";
import { departments } from "@/lib/data";
export default function Appointments() {
  const { patients, setPatients, currentUser, hospitals } = useQueue();
  const assignedHospital = hospitals.find((h) => h.id === currentUser?.hospitalId);
  const assignedDepartments = assignedHospital?.departments.filter((d) => d.id === currentUser?.departmentId) ?? departments;
  const rows = patients
    .filter((p) => p.hospitalId === currentUser?.hospitalId && p.departmentId === currentUser?.departmentId && (p.status === "Booked" || p.status === "Waiting"))
    .sort((a, b) => a.time.localeCompare(b.time));
  return (
    <Layout>
      <main className="staff-layout">
        <StaffNav />
        <section className="staff-main">
          <div className="staff-top">
            <div>
              <span className="eyebrow">SUNDAY · DECEMBER 6, 2026</span>
              <h1>
                Appointments <span>▣</span>
              </h1>
              <p>Today's bookings, all in one place.</p>
            </div>
            <div className="live-chip">
              <i /> {rows.length} upcoming
            </div>
          </div>
          <div className="appointment-layout">
            <article className="card appointment-calendar">
              <span className="eyebrow">DECEMBER 2026</span>
              <div className="calendar-head">
                <button>‹</button>
                <h2>Sunday, Dec 6</h2>
                <button>›</button>
              </div>
              <div className="calendar-grid">
                {[
                  "S",
                  "M",
                  "T",
                  "W",
                  "T",
                  "F",
                  "S",
                  ...Array.from({ length: 35 }, (_, i) =>
                    String(i < 1 ? 29 : i > 31 ? i - 31 : i),
                  ),
                ].map((d, i) => (
                  <span className={i === 13 ? "selected-day" : ""} key={i}>
                    {d}
                  </span>
                ))}
              </div>
              <div className="capacity-settings">
                <h3>Slot capacity</h3>
                {assignedDepartments.map((d) => (
                  <label key={d.id}>
                    {d.short}
                    <input type="number" defaultValue={d.capacity} />
                    <small>patients / slot</small>
                  </label>
                ))}
              </div>
            </article>
            <article className="card appointment-list">
              <div className="card-heading">
                <div>
                  <h2>Today’s appointments</h2>
                  <p>{rows.length} patients scheduled</p>
                </div>
              </div>
              {rows.map((p) => (
                <div className="appointment-row" key={p.id}>
                  <span className="appointment-time">{formatSlot(p.time)}</span>
                  <span className="table-avatar">{p.name[0]}</span>
                  <div>
                    <b>{p.name}</b>
                    <small>
                      {departments.find((d) => d.id === p.department)?.short} ·{" "}
                      {p.token}
                    </small>
                  </div>
                  <span className="tag neutral">{p.status}</span>
                  <select
                    aria-label={`Reschedule ${p.name}`}
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        setPatients((ps) =>
                          ps.map((x) =>
                            x.id === p.id
                              ? {
                                  ...x,
                                  time: e.target.value,
                                  status: "Rescheduled",
                                }
                              : x,
                          ),
                        );
                      }
                    }}
                  >
                    <option value="">Reschedule</option>
                    <option>11:00</option>
                    <option>12:00</option>
                    <option>14:00</option>
                  </select>
                  <button
                    className="table-action"
                    onClick={() =>
                      setPatients((ps) =>
                        ps.map((x) =>
                          x.id === p.id ? { ...x, status: "Missed" } : x,
                        ),
                      )
                    }
                  >
                    Cancel
                  </button>
                </div>
              ))}
            </article>
          </div>
        </section>
      </main>
    </Layout>
  );
}
