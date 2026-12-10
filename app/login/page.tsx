"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueue } from "@/components/QueueContext";
import type { UserRole } from "@/lib/types";

const roles: UserRole[] = ["patient", "staff", "admin"];
const roleTranslationKeys = {
  patient: "patientRole",
  staff: "staffRole",
  admin: "adminRole",
} as const;

export default function LoginPage() {
  const queue = useQueue();
  const router = useRouter();
  const [role, setRole] = useState<UserRole>("patient");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error") === "role") setError("This account does not have access to that page.");
    else if (params.get("error") === "login") setError("Please log in to continue.");
  }, []);

  const isPatient = role === "patient";

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, name, phone, otp, username, password }),
      });
      const result = await response.json() as { error?: string; user?: { id: string; name: string; phone: string | null; role: UserRole; username: string | null; hospital_id: string | null; department_id: string | null; language: "en" | "kn"; theme: "light" | "dark" } };
      if (!response.ok) {
        setError(result.error ?? "Login failed.");
        return;
      }
      const user = result.user;
      if (!user || user.role !== role) throw new Error("Login returned no matching user.");
      void queue.refreshData().catch((cause) => console.error("CareQueue queue data could not refresh after login:", cause));
      queue.patch({ currentUser: {
        id: user.id, name: user.name, phone: user.phone ?? "", role: user.role,
        username: user.username ?? user.phone ?? "", hospitalId: user.hospital_id ?? "", departmentId: null,
      }, language: user.language, dark: user.theme === "dark" });
      router.replace(role === "admin" ? "/admin" : role === "staff" ? "/staff" : "/");
      router.refresh();
    } catch (cause) {
      console.error("CareQueue login flow failed:", cause);
      const detail = cause instanceof Error ? cause.message : String(cause);
      setError(detail || "Login failed.");
    }
  }

  function handleRoleChange(nextRole: UserRole) {
    setRole(nextRole);
    setError("");
  }

  function handlePhoneChange(value: string) {
    setPhone(value.replace(/\D/g, "").slice(0, 10));
  }

  function handleOtpChange(value: string) {
    setOtp(value.replace(/\D/g, "").slice(0, 4));
  }

  return (
    <main className="login-page role-login-page">
      <section className="login-card role-login-card">
        <div className="brand-mark" aria-hidden="true">
          ✚
        </div>
        <span className="eyebrow">CAREQUEUE · BENGALURU</span>
        <h1>{queue.t("loginWelcome")}</h1>
        <p>{queue.t("loginSubtitle")}</p>

        <div
          className="role-selector"
          role="group"
          aria-label={queue.t("chooseRole")}
        >
          {roles.map((option) => (
            <button
              type="button"
              key={option}
              className={role === option ? "active" : ""}
              onClick={() => handleRoleChange(option)}
            >
              {queue.t(roleTranslationKeys[option])}
            </button>
          ))}
        </div>

        <form onSubmit={handleLogin}>
          {role === "patient" ? (
            <>
              <label className="field-label">
                {queue.t("phoneLogin")}
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(event) => handlePhoneChange(event.target.value)}
                  placeholder="9876543210"
                />
              </label>
              <label className="field-label">
                {queue.t("name")}
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                />
              </label>
              <label className="field-label">
                {queue.t("oneTimePassword")}
                <input
                  inputMode="numeric"
                  maxLength={4}
                  value={otp}
                  onChange={(event) => handleOtpChange(event.target.value)}
                  placeholder="1234"
                />
              </label>
              {process.env.NODE_ENV !== "production" && <p className="login-hint">Demo OTP: 1234</p>}
            </>
          ) : (
            <>
              <label className="field-label">
                {queue.t("usernameLabel")}
                <input
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  required
                />
              </label>
              <label className="field-label">
                {queue.t("password")}
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </label>
            </>
          )}

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}
          <button className="btn-primary full-btn" type="submit">
            {queue.t("logIn")} →
          </button>
        </form>

        <button
          className="lang-btn login-language"
          type="button"
          onClick={() =>
            queue.patch({ language: queue.language === "kn" ? "en" : "kn" })
          }
        >
          {queue.language === "kn" ? queue.t("english") : queue.t("kannada")}
        </button>
      </section>
    </main>
  );
}
