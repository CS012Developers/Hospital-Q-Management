"use client";
import Link from "next/link";
import React from "react";
import { usePathname } from "next/navigation";
import { useQueue } from "./QueueContext";
export function Header() {
  const { t, language, patch, dark } = useQueue();
  return (
    <header className="topbar">
      <Link href="/" className="brand">
        <span className="brand-mark">✚</span>
        <span>
          {t("brand")}
          <small>HEALTH CAMPUS</small>
        </span>
      </Link>
      <nav className="nav">
        <Link href="/book">{t("book")}</Link>
        <Link href="/track">{t("track")}</Link>
        <Link href="/staff">{t("staff")}</Link>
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
        <Link className="avatar" href="/staff">
          S
        </Link>
      </div>
    </header>
  );
}
export function Layout({ children }: { children: React.ReactNode }) {
  const { dark } = useQueue();
  return (
    <div className={dark ? "app dark" : "app"}>
      <Header />
      {children}
      <footer className="footer">
        <span>✚ CareQueue</span>
        <span>{useQueue().t("footer")}</span>
        <span>© 2026 Heal Campus</span>
      </footer>
      <VoiceAssistant />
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
  const { t, patients, language } = useQueue();
  const [open, setOpen] = React.useState(false),
    [input, setInput] = React.useState(""),
    [messages, setMessages] = React.useState<string[]>([]),
    [listening, setListening] = React.useState(false);
  const reply = (q: string) => {
    const text = q.toLowerCase();
    const mine = patients.find(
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
