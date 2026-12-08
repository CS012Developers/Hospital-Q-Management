"use client";
import { useState, useEffect } from "react";
import { Layout } from "@/components/Shell";
import { useQueue } from "@/components/QueueContext";
import { departments } from "@/lib/data";
import { estimateWait, formatTime, leaveAt } from "@/lib/eta";
import { queueOrder } from "@/lib/eta";
import { queueStatusLabel } from "@/lib/hospital-labels";
import type { Patient } from "@/lib/types";
export default function Track() {
  const { t, patients, tick, language, priorityEnabled, currentUser } = useQueue();
  const ownedPatients = patients.filter((p) => currentUser?.role !== "patient" || p.phone === currentUser.phone);
  const [query, Q] = useState(""),
    [mine, M] = useState<Patient | null>(null),
    [feedback, F] = useState(false);
  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get("token");
    if (initial) Q(initial);
  }, []);
  useEffect(() => {
    if (query) {
      M(
        ownedPatients.find(
          (p) =>
            p.token.toLowerCase() === query.toLowerCase() || p.phone === query,
        ) || null,
      );
    }
  }, [query, ownedPatients, tick]);
  const now = patients.find((p) => p.hospitalId === mine?.hospitalId && p.departmentId === mine?.departmentId && p.status === "Now serving");
  const dep = mine
    ? departments.find((d) => d.id === mine.department)!
    : departments[0];
  const departmentQueue = mine ? queueOrder(patients.filter((p) =>
    p.hospitalId === mine.hospitalId && p.departmentId === mine.departmentId &&
    ["Waiting", "Booked", "Your turn soon"].includes(p.status),
  ), priorityEnabled) : [];
  const ahead = mine ? Math.max(0, departmentQueue.findIndex((p) => p.id === mine.id)) : 0;
  const delay = mine
    ? Math.max(
        0,
        ...patients
          .filter((p) => p.hospitalId === mine.hospitalId && p.departmentId === mine.departmentId)
          .map((p) => p.delay),
      )
    : 0;
  const wait = mine ? estimateWait(ahead, dep, delay) : 24;
  const call = new Date(Date.now() + wait * 60000);
  const leaving = leaveAt(call, mine?.travel ?? 20);
  const status =
    mine?.status === "Booked"
      ? "Booked"
      : mine?.status === "Missed"
        ? "Missed"
        : mine?.status === "Completed"
          ? "Completed"
          : ahead < 3
            ? "Your turn soon"
            : "Waiting";
  return (
    <Layout>
      <main className="page-wrap tracker-page">
        <div className="page-heading">
          <div>
            <span className="eyebrow">LIVE QUEUE TRACKER</span>
            <h1>{t("trackTitle")}</h1>
            <p>Real-time updates, so your day stays yours.</p>
          </div>
          <span className="live-chip">
            <i /> LIVE · updates every 5 sec
          </span>
        </div>
        {!mine ? (
          <section className="lookup-card">
            <span className="lookup-mascot" aria-hidden="true"><svg width="76" height="76" viewBox="0 0 64 64"><path d="M32 55S8 41 8 24C8 13 22 8 32 21 42 8 56 13 56 24c0 17-24 31-24 31Z"/><path d="M23 31h.1M41 31h.1M25 39c4 5 10 5 14 0"/></svg></span>
            <span className="lookup-icon">⌖</span>
            <h2>Find your place in line.</h2>
            <p>
              Enter the token from your booking confirmation, or your phone
              number.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                M(
                  ownedPatients.find(
                    (p) =>
                      p.token.toLowerCase() === query.toLowerCase() ||
                      p.phone === query,
                  ) || null,
                );
              }}
            >
              <input
                value={query}
                onChange={(e) => Q(e.target.value)}
                placeholder={t("enterToken")}
                aria-label={t("enterToken")}
              />
              <button className="btn-primary">{t("find")} →</button>
            </form>
            {query && (
              <small className="muted">
                Try a seeded token like GM-001 or 9876543000
              </small>
            )}
          </section>
        ) : (
          <>
            {mine.status === "Now serving" && <div className="called-banner"><span className="banner-mascot" aria-hidden="true"><svg width="62" height="62" viewBox="0 0 64 64"><path d="M32 55S8 41 8 24C8 13 22 8 32 21 42 8 56 13 56 24c0 17-24 31-24 31Z"/><path d="M23 31h.1M41 31h.1M25 39c4 5 10 5 14 0"/></svg></span><span><b>{language === "kn" ? "ನಿಮ್ಮ ಸರದಿ ಬಂದಿದೆ. ಕೌಂಟರ್‌ಗೆ ಬನ್ನಿ!" : "You’re next. Head to the counter!"}</b><small>{mine.token} · {dep.room}</small></span></div>}
            <div className="delay-banner">
              ⓘ &nbsp;
              <b>
                {delay
                  ? `${t("delay")}: Doctor delayed by ${delay} min`
                  : "You’re all set for today"}
              </b>
              <span>
                {delay
                  ? "Your estimated time has been updated."
                  : "Your queue is moving smoothly."}
              </span>
            </div>
            <div className="tracker-grid">
              <section className="card now-card">
                <div className="now-heading">
                  <span>
                    <i /> {t("nowServing")}
                  </span>
                  <span className="live-chip">{dep.name}</span>
                </div>
                <div className="now-token">{now?.token ?? `${dep.id}-014`}</div>
                <p>
                  {dep.room} · {language === "kn" ? "ಸಮಾಲೋಚನೆ ನಡೆಯುತ್ತಿದೆ" : "Consultation in progress"}
                </p>
                <div className="queue-stats">
                  <div>
                    <b>{ahead}</b>
                    <span>{t("peopleAhead")}</span>
                  </div>
                  <div>
                    <b>
                      ~{wait} <small>min</small>
                    </b>
                    <span>{t("estimatedWait")}</span>
                  </div>
                  <div>
                    <b className="status-text">{queueStatusLabel(status, language === "kn")}</b>
                    <span>{t("status")}</span>
                  </div>
                </div>
                <div className="progress-head">
                  <span>Your place in line</span>
                  <b>
                    {status === "Your turn soon"
                      ? "Almost there"
                      : "Moving along"}
                  </b>
                </div>
                <div className="progress-track">
                  <i
                    style={{
                      width: `${Math.max(10, 100 - Math.min(ahead, 10) * 10)}%`,
                    }}
                  />
                </div>
                <div className="you-token">
                  <span className="you-avatar">{mine.name[0]}</span>
                  <div>
                    <small>YOUR TOKEN</small>
                    <b>
                      {mine.token} · {mine.name}
                    </b>
                  </div>
                  <span className="status-pill">
                    <i /> {queueStatusLabel(status, language === "kn")}
                  </span>
                </div>
              </section>
              <aside className="leave-card">
                <div className="leave-icon">⌖</div>
                <span className="eyebrow">{t("leaveTitle")}</span>
                <h2>{t("leaveAt")}</h2>
                <div className="leave-time">{formatTime(leaving)}</div>
                <p>{t("buffer")}</p>
                <div className="countdown">
                  ◷ &nbsp;{" "}
                  {leaving.getTime() <= Date.now()
                    ? "It’s time to head out"
                    : `Leave in about ${Math.max(0, Math.round((leaving.getTime() - Date.now()) / 60000))} min`}
                </div>
                <div className="leave-foot">
                  Estimated call time <b>{formatTime(call)}</b>
                </div>
              </aside>
              <section className="card upcoming-card">
                <div className="card-heading">
                  <div>
                    <h2>{t("nextUp")}</h2>
                    <p>Tokens around your turn</p>
                  </div>
                  <span className="live-chip">
                    <i /> Live
                  </span>
                </div>
                {departmentQueue
                  .slice(0, 5)
                  .map((p, i) => (
                    <div
                      className={
                        p.id === mine.id ? "queue-row you-row" : "queue-row"
                      }
                      key={p.id}
                    >
                      <span className="queue-number">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <b>
                          {p.id === mine.id ? "You · " : ""}
                          {p.token}
                        </b>
                        <small>
                          {p.id === mine.id
                            ? mine.name
                            : p.priority !== "None"
                              ? p.priority
                              : "Appointment"}
                        </small>
                      </div>
                      <span>
                        ~{Math.max(0, (i + 1) * dep.avgMinutes + delay)} min
                      </span>
                    </div>
                  ))}
              </section>
              <section className="card status-info">
                <span className="info-icon">✦</span>
                <h3>A little more time for yourself.</h3>
                <p>
                  We’ll keep your queue time updated. Come to {dep.room} when
                  your token is next.
                </p>
                <button className="text-link" onClick={() => F(true)}>
                  How was your visit? →
                </button>
              </section>
            </div>
            {status === "Missed" && (
              <div className="missed-banner">
                <b>You missed your turn.</b>
                <span>
                  You have a 10-minute grace period to arrive before your token
                  is released.
                </span>
                <button
                  className="btn-primary"
                  onClick={() => {
                    M({ ...mine, status: "Waiting" });
                  }}
                >
                  ↺ &nbsp;{t("rejoin")}
                </button>
              </div>
            )}
            {(status === "Completed" || feedback) && (
              <div className="feedback-box">
                <h3>{t("feedbackTitle")}</h3>
                <div className="stars">
                  {[1, 2, 3, 4, 5].map((x) => (
                    <button
                      key={x}
                      onClick={(e) =>
                        e.currentTarget.classList.toggle("picked")
                      }
                    >
                      ★
                    </button>
                  ))}
                </div>
                <textarea placeholder="Anything you'd like us to know?" />
                <button className="btn-primary" onClick={() => F(false)}>
                  {t("submit")}
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </Layout>
  );
}
