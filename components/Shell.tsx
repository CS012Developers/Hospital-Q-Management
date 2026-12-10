"use client";
import Link from "next/link";
import React from "react";
import { usePathname } from "next/navigation";
import { useQueue } from "./QueueContext";
import { Navbar } from "./navigation/Navbar";
import { matchVoiceIntent } from "@/lib/voice/intents";
import { estimateQueueWait, getQueuePosition, type QueueEntry } from "@/lib/queue";
import { formatSlot } from "@/lib/time";
import { localDateInputValue } from "@/lib/time";

type SpeechResultEvent = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
type SpeechErrorEvent = { error: string };
type SpeechRecognizer = {
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: SpeechErrorEvent) => void) | null;
  start: () => void;
};
type SpeechWindow = Window & { SpeechRecognition?: new () => SpeechRecognizer; webkitSpeechRecognition?: new () => SpeechRecognizer };
export function Layout({ children }: { children: React.ReactNode }) {
  const { dark, language, currentUser } = useQueue();
  return (
    <div className={dark ? "app dark" : "app"}>
      <Navbar />
      {currentUser?.role === "patient" && (
        <nav className="mobile-nav" aria-label="Main navigation">
          {language === "kn" ? (
            <>
              <Link href="/">
                <span>🏥</span>ಆಸ್ಪತ್ರೆಗಳು
              </Link>
              <Link href="/book">
                <span>♥</span>ಟೋಕನ್
              </Link>
            </>
          ) : (
            <>
              <Link href="/">
                <span>🏥</span>Hospitals
              </Link>
              <Link href="/book">
                <span>♥</span>Book
              </Link>
            </>
          )}
        </nav>
      )}
      {currentUser?.role === "staff" && (
        <nav className="mobile-nav" aria-label="Staff navigation">
          <Link href="/staff">
            <span>◷</span>
            {language === "kn" ? "ಸರದಿ" : "Queue"}
          </Link>
          <Link href="/staff/appointments">
            <span>▦</span>
            {language === "kn" ? "ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್" : "Visits"}
          </Link>
          <Link href="/staff/analytics">
            <span>▥</span>
            {language === "kn" ? "ವಿಶ್ಲೇಷಣೆ" : "Insights"}
          </Link>
          <Link href="/staff/settings">
            <span>⚙</span>
            {language === "kn" ? "ಸೆಟ್ಟಿಂಗ್" : "Settings"}
          </Link>
        </nav>
      )}
      {currentUser?.role === "admin" && (
        <nav className="mobile-nav" aria-label="Admin navigation">
          <Link href="/admin">
            <span>⚙</span>
            {language === "kn" ? "ನಿರ್ವಹಣೆ" : "Manage"}
          </Link>
          <Link href="/display">
            <span>▤</span>
            {language === "kn" ? "ಪ್ರದರ್ಶನ" : "Display"}
          </Link>
        </nav>
      )}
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
  const { t, patients, language, currentUser, hospitals } = useQueue();
  const [open, setOpen] = React.useState(false),
    [input, setInput] = React.useState(""),
    [messages, setMessages] = React.useState<string[]>([]),
    [listening, setListening] = React.useState(false),
    [transcript, setTranscript] = React.useState("");
  const fill = (template: string, values: Record<string, string | number>) =>
    Object.entries(values).reduce((result, [key, value]) => result.replaceAll(`{${key}}`, String(value)), template);
  const reply = (q: string) => {
    const intent = matchVoiceIntent(q);
    const mine = patients
      .filter((patient) => patient.phone === currentUser?.phone && patient.date === localDateInputValue())
      .filter((patient) => !["Completed", "Missed", "Rescheduled"].includes(patient.status))
      .sort((left, right) => right.arrival - left.arrival)[0];
    let answer = t("voiceNoActiveToken");
    if (mine) {
      const statuses: Record<string, QueueEntry["status"]> = { Booked: "booked", Waiting: "waiting", "Your turn soon": "waiting", "Now serving": "called", Completed: "completed", Missed: "no_show", Rescheduled: "cancelled" };
      const priorities: Record<string, QueueEntry["priority"]> = { None: "none", "Elderly (60+)": "elderly", "Pregnant woman": "pregnant", "Special needs": "special_needs" };
      const entries: QueueEntry[] = patients.filter((patient) => patient.hospitalId === mine.hospitalId && patient.departmentId === mine.departmentId && patient.date === mine.date).map((patient) => ({
        id: patient.id, hospitalId: patient.hospitalId, departmentId: patient.departmentId, date: patient.date,
        token: patient.token, tokenNumber: Number(patient.token.split("-").at(-1)) || 0, slotTime: patient.time,
        priority: priorities[patient.priority] ?? "none", status: statuses[patient.status] ?? "waiting", reportedDelayMinutes: patient.delay,
      }));
      const current = entries.find((entry) => entry.id === mine.id);
      const position = current ? getQueuePosition(current, entries) : null;
      const ahead = position === null ? 0 : position - 1;
      const departmentInfo = hospitals.find((hospital) => hospital.id === mine.hospitalId)?.departments.find((department) => department.id === mine.departmentId);
      const wait = estimateQueueWait(ahead, departmentInfo?.avgMinutes ?? 10, mine.delay);
      const serving = entries.find((entry) => entry.status === "called");
      const room = departmentInfo?.room ?? "";
      if (intent === "position") answer = fill(t("voicePositionAnswer"), { value: position ?? 0 });
      else if (intent === "people_ahead") answer = fill(t("voiceAheadAnswer"), { value: ahead });
      else if (intent === "estimated_wait") answer = fill(t("voiceWaitAnswer"), { value: wait });
      else if (intent === "now_serving") answer = fill(t("voiceNowServingAnswer"), { value: serving?.token ?? (language === "kn" ? "ಯಾರೂ ಇಲ್ಲ" : "No one is being called") });
      else if (intent === "leave_time") {
        const leaveAfter = Math.max(0, wait - mine.travel - 10);
        const leaveAt = new Date(Date.now() + leaveAfter * 60_000).toLocaleTimeString(language === "kn" ? "kn-IN" : "en-IN", { hour: "numeric", minute: "2-digit" });
        answer = fill(t("voiceLeaveAnswer"), { value: leaveAt });
      } else if (intent === "doctor_room") answer = fill(t("voiceAppointmentAnswer"), { value: formatSlot(mine.time), room });
      else answer = fill(t("voiceTokenAnswer"), { token: mine.token, status: mine.status, position: position ?? 0 });
      if (mine.status === "Now serving" || mine.status === "Completed") answer = fill(t("voiceTokenAnswer"), { token: mine.token, status: mine.status, position: position ?? 0 });
    }
    setMessages((m) => [...m, `You: ${q}`, `CareQueue: ${answer}`]);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const voices = window.speechSynthesis.getVoices();
      const voice = language === "kn" ? voices.find((candidate) => candidate.lang.toLowerCase().startsWith("kn")) : voices.find((candidate) => candidate.lang.toLowerCase() === "en-in");
      if (language !== "kn" || voice) {
        const utterance = new SpeechSynthesisUtterance(answer);
        utterance.lang = language === "kn" ? "kn-IN" : "en-IN";
        if (voice) utterance.voice = voice;
        window.speechSynthesis.speak(utterance);
      }
    }
  };
  const listen = () => {
    const speechWindow = window as SpeechWindow;
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setMessages((history) => [...history, `CareQueue: ${t("voiceUnsupported")}`]);
      return;
    }
    const rec = new Recognition();
    rec.lang = language === "kn" ? "kn-IN" : "en-IN";
    rec.onstart = () => setListening(true);
    rec.onend = () => { setListening(false); setTranscript(""); };
    rec.onerror = (event) => {
      setListening(false);
      const message = event.error === "not-allowed" || event.error === "service-not-allowed"
        ? t("voiceDenied")
        : event.error === "no-speech" ? t("voiceNoSpeech")
          : event.error === "audio-capture" ? t("voiceNoMic")
            : t("voiceFailed");
      setMessages((history) => [...history, `CareQueue: ${message}`]);
    };
    rec.onresult = (event) => {
      const spoken = event.results[0]?.[0]?.transcript ?? "";
      setTranscript(spoken);
      if (spoken) reply(spoken);
    };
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
                {t("voicePrompt")}
              </p>
            )}
            {listening && (
              <p className="listening">
                {t("voiceListening")} <i />
              </p>
            )}
            {transcript && <p className="chat-you" aria-live="polite">{transcript}</p>}
          </div>
          <div className="voice-controls">
            <button className="mic-btn" onClick={listen}>
              🎙 {listening ? t("voiceListening") : t("voiceSpeak")}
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
                placeholder={t("voiceType")}
                aria-label={t("voiceType")}
              />
              <button>↗</button>
            </form>
          </div>
        </section>
      )}
    </>
  );
}
