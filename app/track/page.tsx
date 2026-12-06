"use client";
import { useState, useEffect } from "react";
import { Layout } from "@/components/Shell";
import { useQueue } from "@/components/QueueContext";
import { departments } from "@/lib/data";
import { estimateWait, formatTime, leaveAt } from "@/lib/eta";
import type { Patient } from "@/lib/types";
export default function Track() {
  const { t, patients, tick } = useQueue();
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
        patients.find(
          (p) =>
            p.token.toLowerCase() === query.toLowerCase() || p.phone === query,
        ) || null,
      );
    }
  }, [query, patients, tick]);
  const now = patients.find((p) => p.status === "Now serving");
  const dep = mine
    ? departments.find((d) => d.id === mine.department)!
    : departments[0];
  const ahead = mine
    ? patients
        .filter(
          (p) =>
            p.department === mine.department &&
            ["Waiting", "Booked", "Your turn soon"].includes(p.status) &&
            p.id !== mine.id,
        )
        .filter(
          (p) => p.priority === "None" || !mine || p.priority === mine.priority,
        ).length
    : 0;
  const delay = mine
    ? Math.max(
        0,
        ...patients
          .filter((p) => p.department === mine.department)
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
                  patients.find(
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
                  {dep.room} · {now?.name ?? "Patient being seen"}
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
                    <b className="status-text">{status}</b>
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
                    <i /> {status}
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
                {patients
                  .filter(
                    (p) =>
                      p.department === mine.department &&
                      ["Waiting", "Booked", "Your turn soon"].includes(
                        p.status,
                      ),
                  )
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
