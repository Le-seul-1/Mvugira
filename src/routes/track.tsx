import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Building2, CalendarClock, MapPin, Search, SearchX } from "lucide-react";

import { AppHeader } from "@/components/AppHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, apiErrorMessage } from "@/lib/api";
import { categoryLabel, formatDateTime } from "@/lib/format";
import { STATUS_ORDER } from "@/lib/reportOptions";
import type { TrackingReport } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/track")({
  validateSearch: (search: Record<string, unknown>): { code?: string } => ({
    code: typeof search.code === "string" && search.code ? search.code : undefined,
  }),
  head: () => ({
    meta: [{ title: "Suivre un signalement — Mvugira" }],
  }),
  component: TrackPage,
});

function normalizeCode(value: string): string {
  return value.trim().toUpperCase();
}

function TrackPage() {
  const { t, i18n } = useTranslation();
  const { code: initialCode } = Route.useSearch();
  const didAutoLookup = useRef(false);

  const [code, setCode] = useState(initialCode ?? "");
  const [result, setResult] = useState<TrackingReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const lookup = useCallback(
    async (rawCode: string) => {
      const value = normalizeCode(rawCode);
      if (!value) return;

      setLoading(true);
      setError(null);
      setNotFound(false);
      try {
        const { data } = await api.get<TrackingReport>(
          `/public/reports/track/${encodeURIComponent(value)}/`,
        );
        setResult(data);
      } catch (err) {
        setResult(null);
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status === 404) {
          setNotFound(true);
        } else {
          setError(apiErrorMessage(err, t("errors.generic")));
        }
      } finally {
        setLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    if (didAutoLookup.current) return;
    if (!initialCode) return;
    didAutoLookup.current = true;
    void lookup(initialCode);
  }, [initialCode, lookup]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void lookup(code);
  };

  const currentIndex = result ? STATUS_ORDER.indexOf(result.status) : -1;

  return (
    <div className="min-h-screen bg-muted/30">
      <AppHeader />
      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {t("track.title")}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("track.lead")}</p>
        </div>

        <Card>
          <CardContent className="p-5 sm:p-6">
            <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-2">
                <Label htmlFor="tracking-code">{t("track.codeLabel")}</Label>
                <Input
                  id="tracking-code"
                  value={code}
                  onChange={(event) => setCode(event.target.value.toUpperCase())}
                  placeholder={t("track.placeholder")}
                  maxLength={14}
                  autoComplete="off"
                  spellCheck={false}
                  className="font-mono text-base tracking-widest"
                  required
                />
                <p className="text-xs text-muted-foreground">{t("track.codeHint")}</p>
              </div>
              <Button type="submit" disabled={loading || !code.trim()} className="sm:mb-5">
                <Search className="h-4 w-4" aria-hidden />
                {loading ? t("track.searching") : t("track.button")}
              </Button>
            </form>
          </CardContent>
        </Card>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
          >
            {error}
          </p>
        )}

        {notFound && (
          <Card className="mt-6 border-dashed">
            <CardContent className="flex flex-col items-center p-8 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                <SearchX className="h-6 w-6" aria-hidden />
              </span>
              <h2 className="mt-3 text-base font-bold text-foreground">{t("track.notFound")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("track.notFoundHelp")}</p>
            </CardContent>
          </Card>
        )}

        {result && (
          <div className="mt-6 space-y-4">
            <Card>
              <CardContent className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("report.trackingCode")}
                    </p>
                    <p className="mt-1 font-mono text-xl font-extrabold tracking-widest text-foreground">
                      {result.tracking_code}
                    </p>
                  </div>
                  <StatusBadge status={result.status} />
                </div>

                <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("report.summaryCategory")}
                    </dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {categoryLabel(t, result.category)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("report.summarySector")}
                    </dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {t(`sector.${result.sector}`)}
                    </dd>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("report.summaryLocation")}
                      </dt>
                      <dd className="mt-0.5 font-medium text-foreground">
                        {[result.commune, result.province].filter(Boolean).join(", ") || "—"}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Building2
                      className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                      aria-hidden
                    />
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("track.organization")}
                      </dt>
                      <dd className="mt-0.5 font-medium text-foreground">
                        {result.assigned_organization_name || t("track.unknownOrg")}
                      </dd>
                    </div>
                  </div>
                </dl>

                <p className="mt-5 flex items-center gap-1.5 border-t pt-4 text-xs text-muted-foreground">
                  <CalendarClock className="h-3.5 w-3.5" aria-hidden />
                  {t("track.lastUpdate")} : {formatDateTime(result.updated_at, i18n.language)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 sm:p-6">
                <h2 className="text-sm font-bold text-foreground">{t("track.timeline")}</h2>

                <ol className="mt-4 grid gap-2 sm:grid-cols-4">
                  {STATUS_ORDER.map((status, index) => {
                    const reached = index <= currentIndex;
                    return (
                      <li
                        key={status}
                        className={cn(
                          "rounded-lg border px-3 py-2 text-center text-xs font-semibold",
                          reached
                            ? "border-primary/30 bg-primary/10 text-primary"
                            : "border-border bg-muted/40 text-muted-foreground",
                        )}
                      >
                        {index + 1}. {t(`status.${status}`)}
                      </li>
                    );
                  })}
                </ol>

                {result.history.length > 0 && (
                  <ul className="mt-5 space-y-3">
                    {result.history.map((item, index) => (
                      <li key={`${item.status}-${item.at}-${index}`} className="flex gap-3">
                        <span
                          className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-primary"
                          aria-hidden
                        />
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {t(`status.${item.status}`)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatDateTime(item.at, i18n.language)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <p className="text-center text-sm text-muted-foreground">
              {t("home.confidential")}{" "}
              <Link to="/report" className="font-semibold text-primary hover:underline">
                {t("home.reportTitle")}
              </Link>
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
