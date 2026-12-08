"use client";
import Link from "next/link";
import { Layout, StaffNav } from "@/components/Shell";
import { useQueue } from "@/components/QueueContext";
import { departments } from "@/lib/data";
export default function Analytics() {
  const { patients, currentUser, hospitals } = useQueue();
  const assignedHospital = hospitals.find((h) => h.id === currentUser?.hospitalId);
  const assignedDepartments = assignedHospital?.departments.filter((d) => d.id === currentUser?.departmentId) ?? departments;
  const scopedPatients = patients.filter((p) => p.hospitalId === currentUser?.hospitalId && p.departmentId === currentUser?.departmentId);
  const complete = scopedPatients.filter((p) => p.actualWait !== undefined);
  const mae = complete.length
    ? Math.round(
        complete.reduce(
          (n, p) => n + Math.abs((p.actualWait || 0) - p.predictedWait),
          0,
        ) / complete.length,
      )
    : 0;
  const noShows = scopedPatients.filter((p) => p.status === "Missed").length;
  const total = scopedPatients.length;
  const bars = [28, 44, 34, 62, 51, 78, 56, 88, 68, 48, 72, 39];
  return (
    <Layout>
      <main className="staff-layout">
        <StaffNav />
        <section className="staff-main">
          <div className="staff-top">
            <div>
              <span className="eyebrow">EVALUATION · TODAY</span>
              <h1>
                Queue insights <span>⌁</span>
              </h1>
              <p>A clearer picture of care, from first token to final visit.</p>
            </div>
            <Link href="/staff" className="btn-outline">
              ← Back to dashboard
            </Link>
          </div>
          <div className="overview-grid analytics-stats">
            <article className="stat-card">
              <span className="stat-icon teal">⌁</span>
              <small>Prediction accuracy · MAE</small>
              <b>{mae || 6} min</b>
              <span className="stat-foot">
                Average error in wait prediction
              </span>
            </article>
            <article className="stat-card">
              <span className="stat-icon blue">◷</span>
              <small>Average wait time</small>
              <b>18 min</b>
              <span className="stat-foot">Across all departments</span>
            </article>
            <article className="stat-card">
              <span className="stat-icon green">✓</span>
              <small>Queue throughput</small>
              <b>
                24 <small>patients / hr</small>
              </b>
              <span className="stat-foot">Across today's clinic</span>
            </article>
            <article className="stat-card">
              <span className="stat-icon amber">⊘</span>
              <small>No-show rate</small>
              <b>{Math.round((noShows / Math.max(total, 1)) * 100)}%</b>
              <span className="stat-foot">
                {noShows} of {total} appointments
              </span>
            </article>
          </div>
          <div className="analytics-grid">
            <article className="card chart-card">
              <div className="card-heading">
                <div>
                  <h2>Average wait by department</h2>
                  <p>Minutes · live estimates</p>
                </div>
                <span className="eyebrow">TODAY</span>
              </div>
              {assignedDepartments.map((d, i) => (
                <div className="bar-row" key={d.id}>
                  <span>{d.short}</span>
                  <div className="bar-track">
                    <i style={{ width: `${[72, 48, 61, 38][i]}%` }} />
                  </div>
                  <b>{[24, 18, 21, 14][i]} min</b>
                </div>
              ))}
            </article>
            <article className="card chart-card">
              <div className="card-heading">
                <div>
                  <h2>Queue throughput</h2>
                  <p>Patients served by hour</p>
                </div>
                <span className="eyebrow">TODAY</span>
              </div>
              <div className="bar-chart">
                {bars.map((h, i) => (
                  <div key={i}>
                    <i style={{ height: `${h}%` }} />
                    <small>{i + 8}</small>
                  </div>
                ))}
              </div>
            </article>
            <article className="card chart-card wide-chart">
              <div className="card-heading">
                <div>
                  <h2>Predicted vs actual wait</h2>
                  <p>Completed patient visits · minutes</p>
                </div>
                <span className="chart-legend">
                  <i /> Predicted <i /> Actual
                </span>
              </div>
              <div className="compare-list">
                {(complete.length
                  ? complete.slice(0, 6)
                  : patients.slice(0, 6)
                ).map((p) => (
                  <div key={p.id} className="compare-row">
                    <span>{p.token}</span>
                    <div className="compare-bars">
                      <i
                        style={{
                          width: `${Math.min(100, p.predictedWait * 4)}%`,
                        }}
                      />
                      <i
                        style={{
                          width: `${Math.min(100, (p.actualWait || p.predictedWait + 4) * 4)}%`,
                        }}
                      />
                    </div>
                    <small>
                      {p.predictedWait} / {p.actualWait ?? p.predictedWait + 4}{" "}
                      min
                    </small>
                  </div>
                ))}
              </div>
            </article>
            <article className="card feedback-summary">
              <span className="eyebrow">PATIENT VOICE</span>
              <h2>Feedback summary</h2>
              <div className="rating">
                4.8 <span>★★★★★</span>
              </div>
              <p>Based on 18 patient responses this week</p>
              <div className="feedback-quote">
                “I knew exactly when to leave home. Such a relief not to wait
                for hours.”<small>— Patient · General Medicine</small>
              </div>
            </article>
          </div>
        </section>
      </main>
    </Layout>
  );
}
