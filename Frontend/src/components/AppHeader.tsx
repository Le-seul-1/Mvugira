import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { LayoutDashboard, LogIn, ShieldCheck } from "lucide-react";

import { LanguageSwitcher } from "./LanguageSwitcher";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const linkBase =
  "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground";
const linkActive = "bg-accent text-accent-foreground";

export function AppHeader({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const { user, isAdmin, isPartner } = useAuth();

  const dashboardPath: "/admin" | "/partner" | null = isAdmin
    ? "/admin"
    : isPartner
      ? "/partner"
      : null;

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75",
        className,
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5" aria-label={t("common.appName")}>
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <ShieldCheck className="h-5 w-5" aria-hidden />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-base font-extrabold tracking-tight text-foreground">
              {t("common.appName")}
            </span>
            <span className="hidden text-[11px] font-medium text-muted-foreground sm:block">
              {t("common.tagline")}
            </span>
          </span>
        </Link>

        <nav
          className="ml-auto hidden items-center gap-1 md:flex"
          aria-label="Navigation principale"
        >
          <Link
            to="/"
            className={linkBase}
            activeProps={{ className: linkActive }}
            activeOptions={{ exact: true }}
          >
            {t("nav.home")}
          </Link>
          <Link to="/report" className={linkBase} activeProps={{ className: linkActive }}>
            {t("nav.report")}
          </Link>
          <Link to="/track" className={linkBase} activeProps={{ className: linkActive }}>
            {t("nav.track")}
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-2 md:ml-2">
          <LanguageSwitcher className="hidden sm:inline-flex" />
          {dashboardPath ? (
            <Link
              to={dashboardPath}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">
                {user?.role === "PARTNER" ? t("nav.partner") : t("nav.admin")}
              </span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background px-3 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-accent"
            >
              <LogIn className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">{t("common.login")}</span>
            </Link>
          )}
        </div>
      </div>

      <nav
        className="flex items-center gap-1 overflow-x-auto border-t border-border/60 px-3 py-1.5 md:hidden"
        aria-label="Navigation mobile"
      >
        <Link
          to="/"
          className={cn(linkBase, "shrink-0")}
          activeProps={{ className: linkActive }}
          activeOptions={{ exact: true }}
        >
          {t("nav.home")}
        </Link>
        <Link
          to="/report"
          className={cn(linkBase, "shrink-0")}
          activeProps={{ className: linkActive }}
        >
          {t("nav.report")}
        </Link>
        <Link
          to="/track"
          className={cn(linkBase, "shrink-0")}
          activeProps={{ className: linkActive }}
        >
          {t("nav.track")}
        </Link>
        <LanguageSwitcher className="ml-auto shrink-0 sm:hidden" />
      </nav>
    </header>
  );
}
