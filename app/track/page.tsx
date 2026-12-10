"use client";
import { useState, useEffect } from "react";
import { Layout } from "@/components/Shell";
import { useQueue } from "@/components/QueueContext";
import { departments } from "@/lib/data";
import { estimateWait, formatTime, leaveAt } from "@/lib/eta";
import { queueStatusLabel } from "@/lib/hospital-labels";
import type { Patient } from "@/lib/types";
import { setStatus, submitFeedback } from "@/lib/api";
import { departmentLabel } from "@/lib/hospital-labels";
import { findToken } from "@/lib/queue";
export default function Track() {
  const { t, patients, setPatients, tick, language, hospitals, hydrated } =
    useQueue();
  const [query, Q] = useState(""),
    [mine, M] = useState<Patient | null>(null),
    [feedback, F] = useState(false),
    [searched, setSearched] = useState(false);
  const [rating, setRating] = useState(0),
    [comment, setComment] = useState(""),
    [feedbackMessage, setFeedbackMessage] = useState("");
  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get("token");
    if (initial) { Q(initial); setSearched(true); }
  }, []);
  useEffect(() => {
    if (searched) M(findToken(query, patients));
  }, [query, patients, tick, searched]);
  const now = patients.find(
    (p) =>
      p.hospitalId === mine?.hospitalId &&
      p.departmentId === mine?.departmentId &&
      p.date === mine?.date &&
      p.status === "Now serving",
  );
  const hospital = mine ? hospitals.find((item) => item.id === mine.hospitalId) : undefined;
  const dep = mine
    ? hospital?.departments.find((item) => item.id === mine.departmentId) ?? departments[0]
    : departments[0];
  const doctor = hospital?.departments.find((item) => item.id === mine?.departmentId)?.doctors.find((item) => item.id === mine?.doctorId);
  const priorityRank = (priority: Patient["priority"]) => ({ "Elderly (60+)": 0, "Pregnant woman": 1, "Special needs": 2, None: 3 })[priority];
  const departmentQueue = mine
    ? patients
        .filter((p) => p.hospitalId === mine.hospitalId && p.departmentId === mine.departmentId && p.date === mine.date && ["Waiting", "Booked", "Your turn soon"].includes(p.status))
        .slice()
        .sort((left, right) => priorityRank(left.priority) - priorityRank(right.priority) || left.time.localeCompare(right.time) || Number(left.token.match(/\d+$/)?.[0] ?? 0) - Number(right.token.match(/\d+$/)?.[0] ?? 0))
    : [];
  const ahead = mine
    ? Math.max(
        0,
        departmentQueue.findIndex((p) => p.id === mine.id),
      )
    : 0;
  const delay = 0;
  const wait = mine ? estimateWait(ahead, dep) : 0;
  const position = mine && ["Waiting", "Booked", "Your turn soon"].includes(mine.status) ? ahead + 1 : null;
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
  const displayStatus = !mine ? "" : mine.status === "Now serving" ? "In consultation" : mine.status === "Missed" ? "No-show" : mine.status === "Your turn soon" ? "Called (your turn)" : mine.status === "Completed" ? "Completed" : "Waiting";
  return (
    <Layout>
      <main className="page-wrap tracker-page">
        <div className="page-heading">
          <div>
            <span className="eyebrow">{t("liveTracker")}</span>
            <h1>{t("trackTitle")}</h1>
            <p>{t("realTimeDay")}</p>
          </div>
          <span className="live-chip">
            <i /> {t("liveUpdates")}
          </span>
        </div>
        {!hydrated ? (
          <section className="lookup-card" role="status">Loading your token…</section>
        ) : !mine ? (
          <section className="lookup-card">
            <span className="lookup-mascot" aria-hidden="true">
              <svg width="76" height="76" viewBox="0 0 64 64">
                <path d="M32 55S8 41 8 24C8 13 22 8 32 21 42 8 56 13 56 24c0 17-24 31-24 31Z" />
                <path d="M23 31h.1M41 31h.1M25 39c4 5 10 5 14 0" />
              </svg>
            </span>
            <span className="lookup-icon">⌖</span>
            <h2>{t("findPlace")}</h2>
            <p>{t("enterBookingDetails")}</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearched(true);
                M(findToken(query, patients));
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
            {searched && <p className="muted" role="status">Token not found, check the number</p>}
          </section>
        ) : (
          <>
            {mine.status === "Now serving" && (
              <div className="called-banner">
                <span className="banner-mascot" aria-hidden="true">
                  <svg width="62" height="62" viewBox="0 0 64 64">
                    <path d="M32 55S8 41 8 24C8 13 22 8 32 21 42 8 56 13 56 24c0 17-24 31-24 31Z" />
                    <path d="M23 31h.1M41 31h.1M25 39c4 5 10 5 14 0" />
                  </svg>
                </span>
                <span>
                  <b>{t("youAreNext")}</b>
                  <small>
                    {mine.token} · {dep.room}
                  </small>
                </span>
              </div>
            )}
            <div className="delay-banner">
              ⓘ &nbsp;
              <b>
                {delay
                  ? `${t("delay")}: ${t("doctorDelayed")} ${delay} ${t("minutes")}`
                  : t("allSetToday")}
              </b>
              <span>{delay ? t("estimatedUpdated") : t("queueMoving")}</span>
            </div>
            <div className="tracker-grid">
              <section className="card now-card">
                <div className="now-heading">
                  <span>
                    <i /> {t("nowServing")}
                  </span>
                <span className="live-chip">{departmentLabel(dep.id, language === "kn")}</span>
                </div>
                <div className="now-token">{now?.token ?? "—"}</div>
                <p>
                  {dep.room} · {t("consultationProgress")}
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
                    <b className="status-text">
                      {queueStatusLabel(displayStatus as Patient["status"], language === "kn")}
                    </b>
                    <span>{t("status")}</span>
                  </div>
                </div>
                <div className="progress-head">
                  <span>{t("yourPlaceInLine")}</span>
                  <b>
                      {status === "Your turn soon"
                      ? t("almostThere")
                      : t("movingAlong")}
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
                    <small>{t("yourTokenLabel")}</small>
                    <b>
                      {mine.token} · {mine.name}
                    </b>
                    <small>{hospital?.name ?? "Hospital"} · {departmentLabel(dep.id, language === "kn")} · {doctor?.name ?? "Doctor"}</small>
                    <small>{t("appointmentLabel")}: {mine.time} · {position === null ? t("notWaiting") : `${t("positionInQueue")}: ${position}`}</small>
                  </div>
                  <span className="status-pill">
                    <i /> {displayStatus}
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
                    ? t("itIsTimeToLeave")
                    : `${t("leaveInAbout")} ${Math.max(0, Math.round((leaving.getTime() - Date.now()) / 60000))} ${t("minutes")}`}
                </div>
                <div className="leave-foot">
                  Estimated call time <b>{formatTime(call)}</b>
                </div>
              </aside>
              <section className="card upcoming-card">
                <div className="card-heading">
                  <div>
                    <h2>{t("nextUp")}</h2>
                    <p>{t("tokensAroundTurn")}</p>
                  </div>
                  <span className="live-chip">
                    <i /> Live
                  </span>
                </div>
                {departmentQueue.slice(0, 5).map((p, i) => (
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
                            : t("appointmentLabel")}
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
                <h3>{t("statusInfoHeading")}</h3>
                <p>
                  {t("statusInfoCopy")} {dep.room} {t("whenTokenNext")}
                </p>
                <button className="text-link" onClick={() => F(true)}>
                  {t("howWasVisit")} →
                </button>
              </section>
            </div>
            {status === "Missed" && (
              <div className="missed-banner">
                <b>{t("missedTurn")}</b>
                <span>{t("gracePeriodCopy")}</span>
                <button
                  className="btn-primary"
                  onClick={() => {
                    setPatients((previous) => setStatus(previous, mine.id, "Waiting"));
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
                      onClick={() => setRating(x)}
                      aria-pressed={rating === x}
                      className={rating >= x ? "picked" : ""}
                    >
                      ★
                    </button>
                  ))}
                </div>
                <textarea value={comment} onChange={(event) => setComment(event.target.value)} placeholder={t("feedbackPlaceholder")} />
                {feedbackMessage && <p role="status">{feedbackMessage}</p>}
                <button className="btn-primary" disabled={!rating} onClick={async () => {
                  try {
                    await submitFeedback(mine.id, rating, comment);
                    setFeedbackMessage(t("thanks"));
                    F(false);
                  } catch {
                    setFeedbackMessage(language === "kn" ? "ಪ್ರತಿಕ್ರಿಯೆ ಕಳುಹಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ." : "Feedback could not be sent. Please try again.");
                  }
                }}>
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
