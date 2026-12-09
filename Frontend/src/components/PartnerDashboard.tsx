import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  Mail,
  MapPin,
  Paperclip,
  Phone,
  Search,
  UserRound,
} from "lucide-react";

import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, apiErrorMessage } from "@/lib/api";
import { categoryLabel, formatDateTime, formatFileSize } from "@/lib/format";
import { STATUS_ORDER } from "@/lib/reportOptions";
import type { Evidence, Paginated, PartnerReport, ReportStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const NON_RECEIVED_STATUSES: ReportStatus[] = ["IN_PROGRESS", "REFERRED", "CLOSED"];

type Notice = { kind: "ok" | "error"; text: string };

export function PartnerDashboard() {
  const { t, i18n } = useTranslation();

  const [reports, setReports] = useState<PartnerReport[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [newStatus, setNewStatus] = useState<ReportStatus>("IN_PROGRESS");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const syncedReportId = useRef<number | null>(null);

  const selected = useMemo(
    () => reports.find((report) => report.id === selectedId) ?? null,
    [reports, selectedId],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setListError(null);

    const params: Record<string, string | number> = { page };
    if (status) params.status = status;
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

    api
      .get<Paginated<PartnerReport>>("/partner/reports/", { params })
      .then(({ data }) => {
        if (cancelled) return;
        setReports(data.results);
        setCount(data.count);
        setHasNext(Boolean(data.next));
      })
      .catch((error) => {
        if (cancelled) return;
        setListError(apiErrorMessage(error, t("errors.generic")));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, status, debouncedSearch, t]);

  useEffect(() => {
    if (!selected) return;
    // Ne réinitialise le formulaire qu'au changement de dossier, pas après
    // l'enregistrement du statut (qui remplace l'objet par une nouvelle version).
    if (syncedReportId.current === selected.id) return;
    syncedReportId.current = selected.id;
    setNewStatus(
      selected.status === "RECEIVED" ? "IN_PROGRESS" : (selected.status as ReportStatus),
    );
    setNote("");
    setNotice(null);
  }, [selected]);

  const updateStatus = async () => {
    if (!selected) return;
    if (newStatus === "CLOSED" && !note.trim()) {
      setNotice({ kind: "error", text: t("partner.notePlaceholder") });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const { data } = await api.post<PartnerReport>(`/partner/reports/${selected.id}/status/`, {
        status: newStatus,
        note: note.trim(),
      });
      setReports((current) => current.map((report) => (report.id === data.id ? data : report)));
      setNote("");
      setNotice({ kind: "ok", text: t("partner.statusUpdated") });
    } catch (error) {
      setNotice({ kind: "error", text: apiErrorMessage(error, t("partner.statusError")) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          {t("partner.title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("partner.subtitle")}</p>
      </header>

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(340px,440px)]">
        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-3 p-4">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={t("admin.searchPlaceholder")}
                    className="pl-8"
                    aria-label={t("common.search")}
                  />
                </div>
                <select
                  value={status}
                  onChange={(event) => {
                    setStatus(event.target.value);
                    setPage(1);
                  }}
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-sm focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  aria-label={t("admin.statusFilter")}
                >
                  <option value="">{t("admin.allStatuses")}</option>
                  {STATUS_ORDER.map((key) => (
                    <option key={key} value={key}>
                      {t(`status.${key}`)}
                    </option>
                  ))}
                </select>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            {loading ? (
              <p className="p-6 text-sm text-muted-foreground">{t("common.loading")}</p>
            ) : listError ? (
              <div className="p-6 text-sm text-destructive">
                <p className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" aria-hidden />
                  {listError}
                </p>
              </div>
            ) : reports.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">{t("partner.noReports")}</p>
            ) : (
              <ul className="divide-y">
                {reports.map((report) => (
                  <li key={report.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(report.id)}
                      className={cn(
                        "flex w-full flex-col gap-2 px-4 py-3 text-left transition hover:bg-accent/50",
                        selectedId === report.id && "bg-accent/60",
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono text-sm font-bold tracking-wide text-foreground">
                          {report.tracking_code}
                        </span>
                        <StatusBadge status={report.status} />
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        {categoryLabel(t, report.category)}
                      </p>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5" aria-hidden />
                        {[report.commune, report.province].filter(Boolean).join(", ") || "—"}
                        <span aria-hidden>·</span>
                        {formatDateTime(report.created_at, i18n.language)}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex items-center justify-between gap-2 border-t px-4 py-3">
              <span className="text-xs text-muted-foreground">
                {t("admin.reportCount", { count })}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                  {t("common.previous")}
                </Button>
                <span className="px-2 text-xs font-semibold text-foreground">
                  {t("common.page", { page })}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!hasNext || loading}
                  onClick={() => setPage((current) => current + 1)}
                >
                  {t("common.next")}
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            </div>
          </Card>
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          {!selected ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center p-8 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                  <ClipboardList className="h-6 w-6" aria-hidden />
                </span>
                <h2 className="mt-3 text-sm font-bold text-foreground">
                  {t("partner.detailTitle")}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">{t("admin.selectReport")}</p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="space-y-5 p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold tracking-wide text-foreground">
                      {selected.tracking_code}
                    </span>
                    <StatusBadge status={selected.status} />
                  </div>
                  <h2 className="mt-2 text-lg font-extrabold tracking-tight text-foreground">
                    {categoryLabel(t, selected.category)}
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" aria-hidden />
                    {[selected.commune, selected.province].filter(Boolean).join(", ") || "—"}
                    <span aria-hidden>·</span>
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden />
                    {formatDateTime(selected.created_at, i18n.language)}
                  </p>
                </div>

                <div className="rounded-lg bg-muted/40 p-3 text-sm leading-relaxed text-foreground">
                  <p className="whitespace-pre-line">{selected.description}</p>
                </div>

                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {t("admin.reporter")}
                  </h3>
                  {selected.is_anonymous ? (
                    <p className="mt-1 text-sm font-medium text-foreground">
                      {t("report.anonymousLabel")}
                    </p>
                  ) : (
                    <div className="mt-1 space-y-1 text-sm">
                      <p className="flex items-center gap-1.5 font-medium text-foreground">
                        <UserRound className="h-4 w-4 text-muted-foreground" aria-hidden />
                        {selected.reporter_name || "—"}
                      </p>
                      {selected.reporter_contact ? (
                        <p className="flex items-center gap-1.5 text-muted-foreground">
                          {selected.reporter_contact.includes("@") ? (
                            <Mail className="h-4 w-4" aria-hidden />
                          ) : (
                            <Phone className="h-4 w-4" aria-hidden />
                          )}
                          {selected.reporter_contact}
                        </p>
                      ) : (
                        <p className="text-xs italic text-muted-foreground">
                          {t("partner.contactHidden")}
                        </p>
                      )}
                    </div>
                  )}
                </section>

                {selected.evidences && selected.evidences.length > 0 && (
                  <section>
                    <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                      {t("admin.evidences")}
                    </h3>
                    <ul className="mt-1.5 space-y-1.5">
                      {selected.evidences.map((evidence) => (
                        <li key={evidence.id}>
                          <EvidenceRow evidence={evidence} />
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {t("partner.updateStatus")}
                  </h3>
                  <div className="mt-2 space-y-2">
                    <Label htmlFor="partner-status" className="text-xs">
                      {t("partner.newStatus")}
                    </Label>
                    <select
                      id="partner-status"
                      value={newStatus}
                      onChange={(event) => setNewStatus(event.target.value as ReportStatus)}
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      {NON_RECEIVED_STATUSES.map((key) => (
                        <option key={key} value={key}>
                          {t(`status.${key}`)}
                        </option>
                      ))}
                    </select>

                    <Textarea
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      placeholder={t("partner.notePlaceholder")}
                      rows={3}
                      maxLength={2000}
                      aria-label={t("partner.note")}
                    />
                    <p className="text-[11px] text-muted-foreground">{t("partner.history")}</p>

                    <Button
                      type="button"
                      onClick={() => void updateStatus()}
                      disabled={saving}
                      className="w-full"
                    >
                      {saving ? t("partner.saving") : t("partner.saveStatus")}
                    </Button>
                  </div>

                  {notice && (
                    <p
                      role="status"
                      className={cn(
                        "mt-3 flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium",
                        notice.kind === "ok"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-destructive/10 text-destructive",
                      )}
                    >
                      {notice.kind === "ok" ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden />
                      ) : (
                        <AlertCircle className="h-4 w-4" aria-hidden />
                      )}
                      {notice.text}
                    </p>
                  )}
                </section>

                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {t("partner.history")}
                  </h3>
                  <ol className="mt-2 space-y-3 border-l pl-4">
                    {(selected.history ?? []).map((item) => (
                      <li key={item.id} className="relative">
                        <span
                          className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-background"
                          aria-hidden
                        />
                        <p className="text-sm font-semibold text-foreground">
                          {t(`status.${item.to_status}`)}
                        </p>
                        {item.note && (
                          <p className="mt-0.5 whitespace-pre-line text-xs text-muted-foreground">
                            {item.note}
                          </p>
                        )}
                        <p className="text-[11px] text-muted-foreground">
                          {formatDateTime(item.created_at, i18n.language)}
                          {item.changed_by_name ? ` · ${item.changed_by_name}` : ""}
                        </p>
                      </li>
                    ))}
                  </ol>
                </section>

                <p className="flex items-center gap-1.5 border-t pt-3 text-xs text-muted-foreground">
                  <Building2 className="h-3.5 w-3.5" aria-hidden />
                  {t("partner.assignedToYou")}
                </p>
              </CardContent>
            </Card>
          )}
        </aside>
      </section>
    </div>
  );
}

function EvidenceRow({ evidence }: { evidence: Evidence }) {
  const { t } = useTranslation();
  const Icon =
    evidence.media_type === "IMAGE"
      ? FileImage
      : evidence.media_type === "VIDEO"
        ? FileVideo
        : evidence.media_type === "AUDIO"
          ? FileAudio
          : FileText;

  return (
    <a
      href={evidence.url ?? "#"}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-2 rounded-md border bg-card px-2.5 py-1.5 text-xs transition hover:bg-accent/50"
    >
      <Paperclip className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
      <Icon className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 flex-1 truncate font-medium text-foreground">
        {evidence.original_name || `#${evidence.id}`}
      </span>
      <span className="shrink-0 text-muted-foreground">{formatFileSize(evidence.size)}</span>
      {evidence.metadata_stripped && (
        <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
          EXIF ✓
        </span>
      )}
      <span className="sr-only">{t("common.view")}</span>
    </a>
  );
}
