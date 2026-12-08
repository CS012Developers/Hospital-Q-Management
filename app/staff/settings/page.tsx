"use client";
import { Layout, StaffNav } from "@/components/Shell";
import { useQueue } from "@/components/QueueContext";
import { departments } from "@/lib/data";
export default function Settings() {
  const q = useQueue();
  const assignedHospital = q.hospitals.find((h) => h.id === q.currentUser?.hospitalId);
  const assignedDepartments = assignedHospital?.departments.filter((d) => d.id === q.currentUser?.departmentId) ?? departments;
  return (
    <Layout>
      <main className="staff-layout">
        <StaffNav />
        <section className="staff-main">
          <div className="staff-top">
            <div>
              <span className="eyebrow">CLINIC CONFIGURATION</span>
              <h1>
                Queue settings <span>⚙</span>
              </h1>
              <p>Make the queue work for the way your campus works.</p>
            </div>
          </div>
          <div className="settings-grid">
            <section className="card settings-card">
              <h2>Consultation times</h2>
              <p>Average consultation duration by department</p>
              {assignedDepartments.map((d) => (
                <label className="setting-row" key={d.id}>
                  <span>
                    <b>{d.name}</b>
                    <small>Used to estimate patient wait times</small>
                  </span>
                  <input type="number" defaultValue={d.avgMinutes} />
                  <small>min</small>
                </label>
              ))}
            </section>
            <section className="card settings-card">
              <h2>No-show management</h2>
              <p>Give patients time to arrive after their token is called</p>
              <label className="setting-row">
                <span>
                  <b>{q.t("grace")}</b>
                  <small>Auto-mark as missed after this time</small>
                </span>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={q.gracePeriod}
                  onChange={(e) => q.patch({ gracePeriod: +e.target.value })}
                />
                <small>min</small>
              </label>
              <h2 className="settings-subhead">Queue policy</h2>
              <label className="setting-row">
                <span>
                  <b>Priority queue</b>
                  <small>
                    Move priority patients ahead of general appointments
                  </small>
                </span>
                <input
                  type="checkbox"
                  checked={q.priorityEnabled}
                  onChange={(e) =>
                    q.patch({ priorityEnabled: e.target.checked })
                  }
                />
              </label>
            </section>
            <section className="card settings-card">
              <h2>Priority categories</h2>
              <p>Priority is applied in line with your hospital's policy.</p>
              {[
                "Elderly patients (60+)",
                "Pregnant women",
                "Patients with special needs",
              ].map((x) => (
                <label className="setting-row" key={x}>
                  <span>
                    <b>{x}</b>
                    <small>Verification required at the hospital</small>
                  </span>
                  <input type="checkbox" defaultChecked />
                </label>
              ))}
            </section>
          </div>
        </section>
      </main>
    </Layout>
  );
}
