"use client";
import Link from "next/link";
import { useQueue } from "@/components/QueueContext";
import { departments } from "@/lib/data";
import { getDepartmentStats } from "@/lib/api";
export default function Display() {
  const { patients, language, patch, audio, tick } = useQueue();
  return (
    <main className="display-page">
      <header className="display-top">
        <Link href="/" className="brand">
          <span className="brand-mark">✚</span>
          <span>
            CareQueue<small>HEAL CAMPUS</small>
          </span>
        </Link>
        <div className="display-live">
          <i /> LIVE · refreshes every 5 sec
        </div>
        <div>
          <button
            className="display-toggle"
            onClick={() => patch({ language: language === "en" ? "kn" : "en" })}
          >
            {language === "en" ? "ಕನ್ನಡ" : "English"}
          </button>
          <button
            className="display-toggle"
            onClick={() => patch({ audio: !audio })}
          >
            {audio ? "♫ Sound on" : "♩ Sound off"}
          </button>
        </div>
      </header>
      <div className="display-heading">
        <span>HEAL CAMPUS · BENGALURU</span>
        <h1>{language === "en" ? "Now serving" : "ಈಗ ಸೇವೆ"}</h1>
        <p>
          Sunday, December 6, 2026 <span>·</span> Please have your token ready
        </p>
      </div>
      <section className="display-grid">
        {departments.map((d) => {
          const s = getDepartmentStats(patients, d.id);
          return (
            <article className="display-dept" key={d.id}>
              <div className="display-dept-head">
                <span>{d.icon}</span>
                <div>
                  <h2>
                    {language === "en"
                      ? d.name
                      : d.id === "GM"
                        ? "ಸಾಮಾನ್ಯ ವೈದ್ಯಕೀಯ"
                        : d.id === "DC"
                          ? "ದಂತ ಆರೈಕೆ"
                          : d.id === "EC"
                            ? "ಕಣ್ಣಿನ ಆರೈಕೆ"
                            : "ಮಕ್ಕಳ ವಿಭಾಗ"}
                  </h2>
                  <small>{d.room}</small>
                </div>
                <span className="dept-queue-count">{s.waiting} waiting</span>
              </div>
              <div className="display-current">
                <small>{language === "en" ? "NOW SERVING" : "ಈಗ ಸೇವೆ"}</small>
                <strong>{s.now?.token ?? "— — —"}</strong>
                <span>{s.now?.name ?? "Ready for next patient"}</span>
              </div>
              <div className="display-next">
                <small>{language === "en" ? "UP NEXT" : "ಮುಂದಿನವರು"}</small>
                <div>
                  {s.next.slice(0, 3).map((p, i) => (
                    <span key={p.id}>
                      <i>{i + 1}</i>
                      {p.token}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </section>
      <footer className="display-footer">
        <span>✚ CareQueue · Your care, without the wait.</span>
        <span>
          🔊{" "}
          {audio
            ? "Audio announcements enabled"
            : "Please listen for your token"}
        </span>
      </footer>
    </main>
  );
}
