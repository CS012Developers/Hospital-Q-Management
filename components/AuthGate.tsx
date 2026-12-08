"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQueue } from "./QueueContext";
import { canUserAccessPath, showScreenForRole } from "@/lib/auth";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { hydrated, currentUser, language } = useQueue();
  const pathname = usePathname(), router = useRouter(), isLogin = pathname === "/login";
  useEffect(() => {
    if (!hydrated) return;
    if (!currentUser) {
      if (!isLogin && window.location.pathname !== "/login") window.location.replace("/login");
      return;
    }
    if (isLogin || !canUserAccessPath(currentUser, pathname)) router.replace(showScreenForRole(currentUser));
  }, [hydrated, currentUser, isLogin, pathname, router]);

  // Render login during server rendering too, so delayed client hydration never
  // leaves a visitor on a branding-only screen.
  if (isLogin && !currentUser) return children;

  if (!hydrated || (!currentUser && !isLogin) || (currentUser && (isLogin || !canUserAccessPath(currentUser, pathname)))) {
    return <main className="auth-loading" aria-live="polite"><span>CareQueue</span>{!currentUser && !isLogin && <a href="/login">{language === "kn" ? "ಲಾಗಿನ್ ಮುಂದುವರಿಸಿ" : "Continue to sign in"}</a>}</main>;
  }
  return children;
}
