import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  BookOpen,
  FileWarning,
  HeartHandshake,
  LifeBuoy,
  Lock,
  Scale,
  SearchCheck,
  ShieldAlert,
  Users,
} from "lucide-react";

import { AppHeader } from "@/components/AppHeader";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mvugira — Votre voix compte" },
      {
        name: "description",
        content:
          "Mvugira : plateforme pour les jeunes du Burundi permettant de signaler les abus et violences basées sur le genre en toute sécurité.",
      },
      { property: "og:title", content: "Mvugira — Votre voix compte" },
      {
        property: "og:description",
        content: "Signaler les abus et violences basées sur le genre en toute sécurité.",
      },
    ],
  }),
  component: HomePage,
});

const HELP_ITEMS = [
  { icon: HeartHandshake, title: "home.helpPsych", subtitle: "home.helpPsychSub" },
  { icon: Scale, title: "home.helpLegal", subtitle: "home.helpLegalSub" },
  { icon: Users, title: "home.helpCommunity", subtitle: "home.helpCommunitySub" },
  { icon: ShieldAlert, title: "home.helpProtection", subtitle: "home.helpProtectionSub" },
] as const;

const RESOURCES = ["home.resource1", "home.resource2", "home.resource3"] as const;

function HomePage() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AppHeader />

      <main className="flex-1">
        <section className="relative overflow-hidden bg-primary text-primary-foreground">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-32 left-1/4 h-72 w-72 rounded-full bg-black/10 blur-3xl"
          />
          <div className="relative mx-auto w-full max-w-6xl px-4 pb-20 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-white ring-1 ring-white/25">
              <Lock className="h-3.5 w-3.5" aria-hidden />
              {t("home.confidential")}
            </span>
            <h1 className="mt-5 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {t("home.question")}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-primary-foreground/85 sm:text-base">
              {t("home.reportSubtitle")} — {t("home.trackSubtitle")}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/report"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-bold text-primary shadow-lg transition hover:bg-white/90"
              >
                <FileWarning className="h-4 w-4" aria-hidden />
                {t("home.reportTitle")}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                to="/track"
                className="inline-flex items-center gap-2 rounded-lg border border-white/40 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <SearchCheck className="h-4 w-4" aria-hidden />
                {t("home.trackTitle")}
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto -mt-12 w-full max-w-6xl px-4 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <ActionCard
              to="/report"
              icon={FileWarning}
              title={t("home.reportTitle")}
              subtitle={t("home.reportSubtitle")}
              accent="bg-primary/10 text-primary"
            />
            <ActionCard
              to="/track"
              icon={SearchCheck}
              title={t("home.trackTitle")}
              subtitle={t("home.trackSubtitle")}
              accent="bg-sky-100 text-sky-700"
            />
            <a
              href="#help"
              className="group rounded-2xl border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-100 text-amber-700">
                <LifeBuoy className="h-5 w-5" aria-hidden />
              </span>
              <h2 className="mt-4 text-base font-bold text-foreground">{t("home.helpTitle")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("home.helpPsychSub")}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                {t("home.helpTitle")}
                <ArrowRight
                  className="h-4 w-4 transition group-hover:translate-x-0.5"
                  aria-hidden
                />
              </span>
            </a>
          </div>
        </section>

        <section id="help" className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-foreground">
                {t("home.helpTitle")}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("home.confidential")}</p>
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {HELP_ITEMS.map((item) => (
              <Card key={item.title} className="border-border/70">
                <CardContent className="p-5">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                    <item.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-3 text-sm font-bold text-foreground">{t(item.title)}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {t(item.subtitle)}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
          <div className="grid gap-6 rounded-3xl border bg-card p-6 shadow-sm sm:p-8 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-foreground">
                {t("home.resourcesTitle")}
              </h2>
              <ul className="mt-4 space-y-3">
                {RESOURCES.map((key) => (
                  <li key={key} className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-primary">
                      <BookOpen className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="text-sm font-medium text-foreground">{t(key)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <blockquote className="relative overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground">
              <div
                aria-hidden
                className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10"
              />
              <p className="relative text-lg font-bold leading-snug">“{t("home.quote")}”</p>
              <p className="relative mt-4 text-sm text-primary-foreground/80">
                {t("common.appName")} · Burundi
              </p>
            </blockquote>
          </div>
        </section>
      </main>

      <footer className="border-t bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © {new Date().getFullYear()} {t("common.appName")} · {t("common.tagline")}
          </p>
          <Link to="/login" className="font-medium text-primary hover:underline">
            {t("home.staffAccess")}
          </Link>
        </div>
      </footer>
    </div>
  );
}

function ActionCard({
  to,
  icon: Icon,
  title,
  subtitle,
  accent,
}: {
  to: "/report" | "/track";
  icon: typeof FileWarning;
  title: string;
  subtitle: string;
  accent: string;
}) {
  return (
    <Link
      to={to}
      className="group rounded-2xl border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <span className={`grid h-11 w-11 place-items-center rounded-xl ${accent}`}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <h2 className="mt-4 text-base font-bold text-foreground">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
        {title}
        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden />
      </span>
    </Link>
  );
}
