import type { ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Building2, LogOut, ShieldCheck } from "lucide-react";

import { LanguageSwitcher } from "./LanguageSwitcher";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const linkBase =
  "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground";
const linkActive = "bg-accent text-accent-foreground";

interface StaffLayoutProps {
  variant: "admin" | "partner";
  children: ReactNode;
}

export function StaffLayout({ variant, children }: StaffLayoutProps) {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const nav: { to: "/admin" | "/admin/partners" | "/partner"; label: string }[] =
    variant === "admin"
      ? [
          { to: "/admin", label: t("nav.admin") },
          { to: "/admin/partners", label: t("admin.partnersTitle") },
        ]
      : [{ to: "/partner", label: t("nav.partner") }];

  const handleLogout = async () => {
    await logout();
    await navigate({ to: "/login" });
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-40 border-b border-border bg-background">
        <div className="mx-auto flex min-h-16 w-full max-w-7xl flex-wrap items-center gap-3 px-4 py-2 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <ShieldCheck className="h-5 w-5" aria-hidden />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-base font-extrabold tracking-tight text-foreground">
                {t("common.appName")}
              </span>
              <span className="text-[11px] font-medium text-muted-foreground">
                {variant === "admin" ? t("nav.admin") : t("nav.partner")}
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 sm:flex" aria-label="Navigation">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={linkBase}
                activeProps={{ className: linkActive }}
                activeOptions={{ exact: item.to === "/admin" || item.to === "/partner" }}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold leading-tight text-foreground">
                {user?.full_name || user?.username}
              </p>
              <p className="flex items-center justify-end gap-1 text-[11px] text-muted-foreground">
                {user?.organization_name ? (
                  <>
                    <Building2 className="h-3 w-3" aria-hidden />
                    {user.organization_name}
                  </>
                ) : (
                  t(`role.${user?.role ?? "BENEFICIARY"}`)
                )}
              </p>
            </div>
            <LanguageSwitcher />
            <button
              type="button"
              onClick={() => void handleLogout()}
              className={cn(linkBase, "inline-flex items-center gap-1.5 text-foreground")}
              title={t("common.logout")}
            >
              <LogOut className="h-4 w-4" aria-hidden />
              <span className="hidden md:inline">{t("common.logout")}</span>
            </button>
          </div>

          <nav className="flex w-full items-center gap-1 border-t border-border/70 pt-1 sm:hidden">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={cn(linkBase, "shrink-0 text-xs")}
                activeProps={{ className: linkActive }}
                activeOptions={{ exact: item.to === "/admin" || item.to === "/partner" }}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
