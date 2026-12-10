"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueue } from "../QueueContext";

type NavigationLinkProps = {
  href: string;
  children: React.ReactNode;
};

function NavigationLink({ href, children }: NavigationLinkProps) {
  const pathname = usePathname();
  const isActive =
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <Link
      className={isActive ? "nav-link active" : "nav-link"}
      href={href}
      aria-current={isActive ? "page" : undefined}
    >
      {children}
    </Link>
  );
}

function ThemeToggle() {
  const { dark, patch, t } = useQueue();
  const label = dark ? t("switchToLight") : t("switchToDark");

  return (
    <button
      className="icon-btn"
      type="button"
      aria-label={label}
      title={label}
      onClick={() => patch({ dark: !dark })}
    >
      {dark ? "☼" : "◐"}
    </button>
  );
}

function LanguageToggle() {
  const { language, patch, t } = useQueue();
  const nextLanguage = language === "en" ? "kn" : "en";
  const label = language === "en" ? t("switchToKannada") : t("switchToEnglish");

  return (
    <button
      className="lang-btn"
      type="button"
      aria-label={label}
      title={label}
      onClick={() => patch({ language: nextLanguage })}
    >
      {nextLanguage === "kn" ? t("kannada") : t("english")}
    </button>
  );
}

function UserControls() {
  const { currentUser, language, patch, t } = useQueue();
  const router = useRouter();
  if (!currentUser) return null;

  const roleLabel =
    currentUser.role === "admin"
      ? t("adminRole")
      : currentUser.role === "staff"
        ? t("staffRole")
        : t("patientRole");

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    patch({ currentUser: null });
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="user-session">
      <span className="session-name">{currentUser.name}</span>
      <span className="role-badge">{roleLabel}</span>
      <button className="logout-btn" type="button" onClick={handleLogout}>
        {language === "kn" ? "ಲಾಗ್ ಔಟ್" : "Logout"}
      </button>
    </div>
  );
}

export function Navbar() {
  const { t, currentUser } = useQueue();
  const isPatient = currentUser?.role === "patient";
  const isStaff = currentUser?.role === "staff";
  const isAdmin = currentUser?.role === "admin";

  return (
    <header className="topbar">
      <Link href="/" className="brand">
        <span className="brand-mark mascot-mark" aria-hidden="true">
          <svg viewBox="0 0 64 64">
            <path d="M32 55S8 41 8 24C8 13 22 8 32 21 42 8 56 13 56 24c0 17-24 31-24 31Z" />
            <path d="M23 31h.1M41 31h.1M25 39c4 5 10 5 14 0" />
          </svg>
        </span>
        <span>
          {t("brand")}
          <small>{t("healthCampus")}</small>
        </span>
      </Link>

      <nav className="nav" aria-label={t("mainNavigation")}>
        {isPatient && (
          <>
            <NavigationLink href="/">{t("hospitals")}</NavigationLink>
            <NavigationLink href="/book">{t("book")}</NavigationLink>
            <NavigationLink href="/track">{t("track")}</NavigationLink>
          </>
        )}
        {isStaff && (
          <>
            <NavigationLink href="/staff">{t("overview")}</NavigationLink>
            <NavigationLink href="/staff/appointments">
              {t("appointments")}
            </NavigationLink>
            <NavigationLink href="/staff/analytics">
              {t("analytics")}
            </NavigationLink>
          </>
        )}
        {isAdmin && (
          <NavigationLink href="/admin">{t("adminDashboard")}</NavigationLink>
        )}
      </nav>

      <div className="head-actions">
        <ThemeToggle />
        <LanguageToggle />
        <UserControls />
      </div>
    </header>
  );
}
