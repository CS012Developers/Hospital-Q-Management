"use client";
import Link from "next/link";
import { Layout } from "@/components/Shell";
import { useQueue } from "@/components/QueueContext";
import { departments } from "@/lib/data";
import { getDepartmentStats } from "@/lib/api";
export default function Home() {
  const { t, patients } = useQueue();
  const generalMedicine = getDepartmentStats(patients, "GM");
  return (
    <Layout>
      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">{t("campusLabel")}</div>
            <h1>{t("welcome")}</h1>
            <p>{t("welcomeSub")}</p>
            <div className="hero-actions">
              <Link className="btn-primary" href="/book">
                {t("book")} <span>→</span>
              </Link>
              <Link className="btn-outline" href="/track">
                ◷ &nbsp;{t("track")}
              </Link>
            </div>
            <div className="hero-trust">
              <span>01 &nbsp;{t("homeTrust1")}</span>
              <span>02 &nbsp;{t("homeTrust2")}</span>
            </div>
          </div>
          <div className="hero-art">
            <article className="clinic-board">
              <header className="board-header">
                <div>
                  <span className="eyebrow">{t("liveQueue")}</span>
                  <small>{t("campusLocation")}</small>
                </div>
                <span className="board-live">
                  <i /> LIVE
                </span>
              </header>
              <div className="board-current">
                <div>
                  <small>{t("nowServing")}</small>
                  <strong>{generalMedicine.now?.token ?? "—"}</strong>
                </div>
                <span className="board-room">ROOM 2</span>
              </div>
              <div className="board-meta">
                <span>
                  {t("peopleWaiting")} <b>{generalMedicine.waiting}</b>
                </span>
                <span>
                  {t("typicalVisit")} <b>8–12 min</b>
                </span>
              </div>
              <div className="board-next">
                <small>{t("comingUp")}</small>
                <div>
                  {generalMedicine.next.slice(0, 3).map((patient, index) => (
                    <span key={patient.id}>
                      <i>0{index + 1}</i>
                      {patient.token}
                    </span>
                  ))}
                </div>
              </div>
              <footer className="board-foot">{t("queueUpdates")}</footer>
            </article>
            <div className="board-side-note">
              <span>01</span>
              {t("boardNote")}
            </div>
          </div>
          <div className="hero-curve" />
        </section>
        <section className="today-strip">
          <div>
            <span className="strip-icon">HC</span>
            <div>
              <small>{t("today")}</small>
              <b>{t("todayHeadline")}</b>
            </div>
          </div>
          <span className="live-chip">
            <i /> {departments.length} {t("departmentsOpen")}
          </span>
        </section>
        <section className="section home-depts">
          <div className="section-heading">
            <div>
              <span className="eyebrow">{t("homeSectionKicker")}</span>
              <h2>{t("homeDeptTitle")}</h2>
            </div>
            <Link href="/book" className="text-link">
              {t("homeAllDepartments")} ↗
            </Link>
          </div>
          <div className="department-grid">
            {departments.map((d) => {
              const s = getDepartmentStats(patients, d.id);
              return (
                <article key={d.id} className="department-card">
                  <div className="dept-icon">{d.icon}</div>
                  <div>
                    <h3>{d.name}</h3>
                    <p>
                      {s.waiting} people in queue{" "}
                      <span className="dot-sep">·</span> ~
                      {s.waiting * d.avgMinutes} min
                    </p>
                  </div>
                  <Link
                    href="/book"
                    className="card-arrow"
                    aria-label={`Book ${d.name}`}
                  >
                    ↗
                  </Link>
                </article>
              );
            })}
          </div>
        </section>
        <section className="steps-band">
          <div>
            <span className="eyebrow">{t("stepsKicker")}</span>
            <h2>{t("stepsHeading")}</h2>
          </div>
          {[
            ["01", t("stepOneTitle"), t("stepOneCopy")],
            ["02", t("stepTwoTitle"), t("stepTwoCopy")],
            ["03", t("stepThreeTitle"), t("stepThreeCopy")],
          ].map((a) => (
            <article key={a[0]}>
              <span>{a[0]}</span>
              <h3>{a[1]}</h3>
              <p>{a[2]}</p>
            </article>
          ))}
        </section>
        <section className="patient-cta">
          <div>
            <span className="eyebrow">{t("ctaKicker")}</span>
            <h2>{t("ctaHeading")}</h2>
          </div>
          <Link className="btn-white" href="/track">
            {t("track")} <span>→</span>
          </Link>
        </section>
      </main>
    </Layout>
  );
}

