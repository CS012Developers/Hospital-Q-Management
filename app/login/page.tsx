"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueue } from "@/components/QueueContext";
import { showScreenForRole } from "@/lib/auth";
import type { AppUser, UserRole } from "@/lib/types";

const roles: UserRole[] = ["patient", "staff", "admin"];
export default function LoginPage() {
  const q = useQueue(), router = useRouter(), kn = q.language === "kn";
  const [role, setRole] = useState<UserRole>("patient"), [phone, setPhone] = useState(""), [otp, setOtp] = useState(""), [name, setName] = useState(""), [username, setUsername] = useState(""), [password, setPassword] = useState(""), [error, setError] = useState("");
  const existing = useMemo(() => q.users.find((u) => u.role === "patient" && u.phone === phone), [q.users, phone]);
  const newPatient = role === "patient" && /^\d{10}$/.test(phone) && !existing;
  const copy = {
    patient: kn ? "ರೋಗಿ" : "Patient", staff: kn ? "ಆಸ್ಪತ್ರೆ ಸಿಬ್ಬಂದಿ" : "Hospital Staff", admin: kn ? "ಆಸ್ಪತ್ರೆ ನಿರ್ವಾಹಕರು" : "Hospital Admin",
    title: kn ? "ಮತ್ತೆ ಸ್ವಾಗತ" : "Welcome to CareQueue", subtitle: kn ? "ನಿಮ್ಮ ಪಾತ್ರ ಆಯ್ಕೆಮಾಡಿ ಮುಂದುವರಿಯಿರಿ." : "Choose your role to continue.",
    phone: kn ? "10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ" : "10 digit phone number", otp: kn ? "OTP" : "One-time password", name: kn ? "ನಿಮ್ಮ ಹೆಸರು" : "Your name",
    username: kn ? "ಬಳಕೆದಾರ ಹೆಸರು" : "Username", password: kn ? "ಪಾಸ್‌ವರ್ಡ್" : "Password", login: kn ? "ಲಾಗಿನ್" : "Log in",
    otpHint: kn ? "ಡೆಮೊ OTP ಯಾವಾಗಲೂ 1234." : "Demo OTP is always 1234.",
    accounts: kn ? "ಸಿಬ್ಬಂದಿ: staff1 / staff123 · ನಿರ್ವಾಹಕರು: admin1 / admin123" : "Demo accounts: staff1 / staff123 · admin1 / admin123",
    required: kn ? "ದಯವಿಟ್ಟು ಎಲ್ಲಾ ವಿವರಗಳನ್ನು ಸರಿಯಾಗಿ ನಮೂದಿಸಿ." : "Please enter all required details correctly.",
    wrong: kn ? "ಲಾಗಿನ್ ವಿವರಗಳು ಸರಿಯಾಗಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ." : "Those login details don’t match. Please try again.",
    phoneError: kn ? "10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ." : "Enter a valid 10-digit phone number.",
    otpError: kn ? "OTP ತಪ್ಪಾಗಿದೆ. ಡೆಮೊ OTP 1234 ಬಳಸಿ." : "That OTP is incorrect. Use the demo OTP 1234.",
  };
  function login(e: React.FormEvent) {
    e.preventDefault(); setError("");
    let user: AppUser | undefined;
    if (role === "patient") {
      if (!/^\d{10}$/.test(phone)) return setError(copy.phoneError);
      if (otp !== "1234") return setError(copy.otpError);
      user = existing;
      if (!user) {
        if (!name.trim()) return setError(copy.required);
        user = { id: "patient-" + phone, role: "patient", username: phone, phone, name: name.trim(), hospitalId: "victoria", departmentId: null };
        q.patch({ users: [...q.users, user], currentUser: user });
      } else q.patch({ currentUser: user });
    } else {
      user = q.users.find((u) => u.role === role && u.username === username.trim() && u.password === password);
      if (!user) return setError(copy.wrong);
      q.patch({ currentUser: user });
    }
    if (user) router.replace(showScreenForRole(user));
  }
  return <main className="login-page role-login-page"><section className="login-card role-login-card">
    <div className="brand-mark">✚</div><span className="eyebrow">CAREQUEUE · BENGALURU</span><h1>{copy.title}</h1><p>{copy.subtitle}</p>
    <div className="role-selector" role="group" aria-label={kn ? "ಪಾತ್ರ ಆಯ್ಕೆಮಾಡಿ" : "Choose a role"}>{roles.map((r) => <button type="button" key={r} className={role === r ? "active" : ""} onClick={() => { setRole(r); setError(""); }}>{copy[r]}</button>)}</div>
    <form onSubmit={login}>
      {role === "patient" ? <>
        <label className="field-label">{copy.phone}<input type="tel" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="9876543210" required /></label>
        {newPatient && <label className="field-label">{copy.name}<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required /></label>}
        <label className="field-label">{copy.otp}<input inputMode="numeric" maxLength={4} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="1234" required /></label>
        <p className="login-hint">{copy.otpHint}</p>
      </> : <>
        <label className="field-label">{copy.username}<input autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required /></label>
        <label className="field-label">{copy.password}<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        <p className="login-hint">{copy.accounts}</p>
      </>}
      {error && <p className="login-error" role="alert">{error}</p>}
      <button className="btn-primary full-btn" type="submit">{copy.login} →</button>
    </form>
    <button className="lang-btn login-language" onClick={() => q.patch({ language: kn ? "en" : "kn" })}>{kn ? "English" : "ಕನ್ನಡ"}</button>
  </section></main>;
}
