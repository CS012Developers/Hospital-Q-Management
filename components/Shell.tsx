"use client";
import Link from "next/link";
import React from "react";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import { useQueue } from "./QueueContext";
export function Header() {
  const { t, language, patch, dark, currentUser } = useQueue();
  const router = useRouter();
  const roleLabel = currentUser?.role === "admin" ? (language === "kn" ? "ನಿರ್ವಾಹಕರು" : "Hospital Admin") : currentUser?.role === "staff" ? (language === "kn" ? "ಸಿಬ್ಬಂದಿ" : "Hospital Staff") : (language === "kn" ? "ರೋಗಿ" : "Patient");
  return (
    <header className="topbar">
      <Link href="/" className="brand">
        <span className="brand-mark mascot-mark" aria-hidden="true"><svg width="38" height="38" viewBox="0 0 64 64"><path d="M32 55S8 41 8 24C8 13 22 8 32 21 42 8 56 13 56 24c0 17-24 31-24 31Z"/><path d="M23 31h.1M41 31h.1M25 39c4 5 10 5 14 0"/></svg></span>
        <span>
          {t("brand")}
          <small>HEALTH CAMPUS</small>
        </span>
      </Link>
      <nav className="nav">
        {currentUser?.role === "patient" && <><Link href="/">{language === "kn" ? "ಆಸ್ಪತ್ರೆಗಳು" : "Hospitals"}</Link><Link href="/book">{t("book")}</Link><Link href="/track">{t("track")}</Link></>}
        {currentUser?.role === "staff" && <><Link href="/staff">{t("overview")}</Link><Link href="/staff/appointments">{t("appointments")}</Link><Link href="/staff/analytics">{t("analytics")}</Link></>}
        {currentUser?.role === "admin" && <Link href="/admin">{language === "kn" ? "ನಿರ್ವಾಹಕ ಫಲಕ" : "Admin dashboard"}</Link>}
      </nav>
      <div className="head-actions">
        <button
          className="icon-btn"
          aria-label={t("dark")}
          onClick={() => patch({ dark: !dark })}
        >
          {dark ? "☼" : "◐"}
        </button>
        <button
          className="lang-btn"
          onClick={() => patch({ language: language === "en" ? "kn" : "en" })}
        >
          {language === "en" ? "ಕನ್ನಡ" : "English"}
        </button>
        {currentUser && <div className="user-session"><span className="session-name">{currentUser.name}</span><span className="role-badge">{roleLabel}</span><button className="logout-btn" onClick={() => { patch({ currentUser: null }); router.replace("/login"); }}>{language === "kn" ? "ಲಾಗ್ ಔಟ್" : "Logout"}</button></div>}
      </div>
    </header>
  );
}
export function Layout({ children }: { children: React.ReactNode }) {
  const { dark, language, currentUser } = useQueue();
  return (
    <div className={dark ? "app dark" : "app"}>
      <Header />
      {currentUser?.role === "patient" && <nav className="mobile-nav" aria-label="Main navigation">
        {language === "kn" ? <><Link href="/"><span>🏥</span>ಆಸ್ಪತ್ರೆಗಳು</Link><Link href="/book"><span>♥</span>ಟೋಕನ್</Link></> : <><Link href="/"><span>🏥</span>Hospitals</Link><Link href="/book"><span>♥</span>Book</Link></>}
      </nav>}
      {currentUser?.role === "staff" && <nav className="mobile-nav" aria-label="Staff navigation"><Link href="/staff"><span>◷</span>{language === "kn" ? "ಸರದಿ" : "Queue"}</Link><Link href="/staff/appointments"><span>▦</span>{language === "kn" ? "ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್" : "Visits"}</Link><Link href="/staff/analytics"><span>▥</span>{language === "kn" ? "ವಿಶ್ಲೇಷಣೆ" : "Insights"}</Link><Link href="/staff/settings"><span>⚙</span>{language === "kn" ? "ಸೆಟ್ಟಿಂಗ್" : "Settings"}</Link></nav>}
      {currentUser?.role === "admin" && <nav className="mobile-nav" aria-label="Admin navigation"><Link href="/admin"><span>⚙</span>{language === "kn" ? "ನಿರ್ವಹಣೆ" : "Manage"}</Link><Link href="/display"><span>▤</span>{language === "kn" ? "ಪ್ರದರ್ಶನ" : "Display"}</Link></nav>}
      {children}
      <footer className="footer">
        <span>✚ CareQueue</span>
        <span>{useQueue().t("footer")}</span>
        <span>© 2026 Heal Campus</span>
      </footer>
      {currentUser?.role === "patient" && <VoiceAssistant />}
    </div>
  );
}
export function StaffNav() {
  const path = usePathname();
  const { t } = useQueue();
  const links = [
    ["/staff", "▦", t("overview")],
    ["/staff/appointments", "▣", t("appointments")],
    ["/staff/analytics", "⌁", t("analytics")],
    ["/staff/settings", "⚙", t("settings")],
    ["/display", "▣", t("display")],
  ];
  return (
    <aside className="sidebar">
      <div className="side-brand">
        <span className="brand-mark">✚</span> CareQueue
      </div>
      <div className="side-caption">WORKSPACE</div>
      {links.map(([href, icon, label]) => (
        <Link
          key={href}
          href={href}
          className={path === href ? "side-link active" : "side-link"}
        >
          <span>{icon}</span>
          {label}
        </Link>
      ))}
      <div className="side-bottom">
        <div className="online-dot" /> Clinic is online{" "}
        <small>Heal Campus · Bengaluru</small>
      </div>
    </aside>
  );
}
export function VoiceAssistant() {
  const { t, patients, language, currentUser } = useQueue();
  const [open, setOpen] = React.useState(false),
    [input, setInput] = React.useState(""),
    [messages, setMessages] = React.useState<string[]>([]),
    [listening, setListening] = React.useState(false);
  const reply = (q: string) => {
    const text = q.toLowerCase();
    const mine = patients.filter((p) => p.phone === currentUser?.phone).find(
      (p) => text.includes(p.token.toLowerCase()) || text.includes(p.phone),
    );
    let answer =
      language === "kn"
        ? "ಕ್ಷಮಿಸಿ, ನಿಮ್ಮ ಟೋಕನ್ ಸಂಖ್ಯೆಯೊಂದಿಗೆ ಮತ್ತೆ ಕೇಳಿ."
        : "Try asking about your token status, wait time, or when to leave home.";
    if (text.includes("which token") || text.includes("being served"))
      answer = `${language === "kn" ? "ಈಗ ಸೇವೆ" : "Now serving"} ${patients.find((p) => p.status === "Now serving")?.token ?? "GM-014"}.`;
    else if (mine) {
      const ahead = patients
        .filter(
          (p) =>
            p.department === mine.department &&
            ["Waiting", "Booked", "Your turn soon"].includes(p.status),
        )
        .findIndex((p) => p.id === mine.id);
      const d = mine.predictedWait;
      answer = text.includes("leave")
        ? `Leave at ${new Date(Date.now() + (d - mine.travel - 10) * 60000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`
        : `${mine.token} is ${mine.status}. About ${d} minutes wait, ${Math.max(ahead, 0)} people ahead.`;
    }
    setMessages((m) => [...m, `You: ${q}`, `CareQueue: ${answer}`]);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(answer);
      u.lang = language === "kn" ? "kn-IN" : "en-IN";
      window.speechSynthesis.speak(u);
    }
  };
  const listen = () => {
    const w = window as any,
      Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Rec) {
      setMessages((m) => [
        ...m,
        "Voice is not supported here. Type your question below.",
      ]);
      return;
    }
    const rec = new Rec();
    rec.lang = language === "kn" ? "kn-IN" : "en-IN";
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => {
      setListening(false);
      setMessages((m) => [
        ...m,
        "Microphone permission was not granted. You can type below.",
      ]);
    };
    rec.onresult = (e: any) => reply(e.results[0][0].transcript);
    rec.start();
  };
  return (
    <>
      <button
        id="voice-assistant-button"
        className="voice-fab"
        onClick={() => setOpen(!open)}
        aria-label={t("micHelp")}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" />
        </svg>
      </button>
      {open && (
        <section className="voice-panel">
          <div className="voice-head">
            <div>
              <b>{t("micHelp")}</b>
              <small>EN-IN · KN-IN</small>
            </div>
            <button onClick={() => setOpen(false)}>×</button>
          </div>
          <div className="chat-lines">
            {messages.length ? (
              messages.map((m, i) => (
                <p
                  key={i}
                  className={m.startsWith("You:") ? "chat-you" : "chat-bot"}
                >
                  {m}
                </p>
              ))
            ) : (
              <p className="muted">
                Ask “How long is my wait?” or tap the mic.
              </p>
            )}
            {listening && (
              <p className="listening">
                Listening… <i />
              </p>
            )}
          </div>
          <div className="voice-controls">
            <button className="mic-btn" onClick={listen}>
              🎙 {listening ? "Listening" : "Speak"}
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (input.trim()) reply(input.trim());
                setInput("");
              }}
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type a question"
                aria-label="Type a question"
              />
              <button>↗</button>
            </form>
          </div>
        </section>
      )}
    </>
  );
}
