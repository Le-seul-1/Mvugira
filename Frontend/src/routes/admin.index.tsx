import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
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
  Inbox,
  MapPin,
  Paperclip,
  Phone,
  Search,
  Send,
  UserRound,
} from "lucide-react";

import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, apiErrorMessage } from "@/lib/api";
import { categoryLabel, formatDateTime, formatFileSize, truncate } from "@/lib/format";
import { STATUS_ORDER } from "@/lib/reportOptions";
import type {
  AdminReport,
  AdminStats,
  Evidence,
  Paginated,
  PartnerOrganization,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [{ title: "Tableau de bord — Mvugira" }],
  }),
  component: AdminDashboard,
});

type Notice = { kind: "ok" | "error"; text: string };

function AdminDashboard() {
  const { t, i18n } = useTranslation();

  const [reports, setReports] = useState<AdminReport[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [unassignedOnly, setUnassignedOnly] = useState(false);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [partners, setPartners] = useState<PartnerOrganization[]>([]);

  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AdminReport | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [assignOrg, setAssignOrg] = useState("");
  const [assignNote, setAssignNote] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const activePartners = useMemo(() => partners.filter((partner) => partner.is_active), [partners]);

  // Recherche différée pour ne pas interroger l'API à chaque frappe.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setListLoading(true);
    setListError(null);

    const params: Record<string, string | number> = { page };
    if (status) params.status = status;
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    if (unassignedOnly) params.unassigned = 1;

    api
      .get<Paginated<AdminReport>>("/admin/reports/", { params })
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
        if (!cancelled) setListLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, status, debouncedSearch, unassignedOnly, reloadToken, t]);

  useEffect(() => {
    let cancelled = false;
    api
      .get<AdminStats>("/admin/stats/")
      .then(({ data }) => {
        if (!cancelled) setStats(data);
      })
      .catch(() => {
        if (!cancelled) setStats(null);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  useEffect(() => {
    let cancelled = false;
    api
      .get<Paginated<PartnerOrganization>>("/admin/partners/", { params: { page_size: 100 } })
      .then(({ data }) => {
        if (!cancelled) setPartners(data.results);
      })
      .catch(() => {
        if (!cancelled) setPartners([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    setDetailError(null);
    setNotice(null);

    api
      .get<AdminReport>(`/admin/reports/${selectedId}/`)
      .then(({ data }) => {
        if (cancelled) return;
        setDetail(data);
        setAssignOrg(data.assigned_organization ? String(data.assigned_organization) : "");
        setAssignNote("");
      })
      .catch((error) => {
        if (cancelled) return;
        setDetailError(apiErrorMessage(error, t("errors.generic")));
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedId, reloadToken, t]);

  const refresh = () => setReloadToken((token) => token + 1);

  const assignReport = async () => {
    if (!detail || !assignOrg) return;
    setAssigning(true);
    setNotice(null);
    try {
      const { data } = await api.post<AdminReport>(`/admin/reports/${detail.id}/assign/`, {
        organization: Number(assignOrg),
        note: assignNote.trim(),
      });
      setDetail(data);
      setAssignOrg(data.assigned_organization ? String(data.assigned_organization) : "");
      setAssignNote("");
      setNotice({ kind: "ok", text: t("admin.assignSuccess") });
      refresh();
    } catch (error) {
      setNotice({ kind: "error", text: apiErrorMessage(error, t("admin.assignError")) });
    } finally {
      setAssigning(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          {t("admin.title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("admin.subtitle")}</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <StatCard
          icon={<ClipboardList className="h-5 w-5" aria-hidden />}
          label={t("admin.statsTotal")}
          value={stats ? String(stats.total) : "—"}
          accent="bg-primary/10 text-primary"
        />
        <StatCard
          icon={<Inbox className="h-5 w-5" aria-hidden />}
          label={t("admin.statsUnassigned")}
          value={stats ? String(stats.unassigned) : "—"}
          accent="bg-amber-100 text-amber-700"
        />
        <StatCard
          icon={<Building2 className="h-5 w-5" aria-hidden />}
          label={t("admin.statsPartners")}
          value={String(activePartners.length)}
          accent="bg-sky-100 text-sky-700"
        />
      </section>

      {stats && (
        <div className="flex flex-wrap gap-2">
          {STATUS_ORDER.map((key) => (
            <span
              key={key}
              className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground"
            >
              {t(`status.${key}`)}
              <span className="font-bold text-foreground">{stats.by_status[key] ?? 0}</span>
            </span>
          ))}
        </div>
      )}

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(340px,420px)]">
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
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  checked={unassignedOnly}
                  onChange={(event) => {
                    setUnassignedOnly(event.target.checked);
                    setPage(1);
                  }}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                {t("admin.unassignedOnly")}
              </label>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            {listLoading ? (
              <p className="p-6 text-sm text-muted-foreground">{t("admin.loadingReports")}</p>
            ) : listError ? (
              <div className="p-6 text-sm text-destructive">
                <p className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" aria-hidden />
                  {listError}
                </p>
                <Button variant="outline" size="sm" className="mt-3" onClick={refresh}>
                  {t("common.retry")}
                </Button>
              </div>
            ) : reports.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">{t("admin.noReports")}</p>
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
                      <p className="text-xs text-muted-foreground">
                        {truncate(
                          [report.commune, report.province].filter(Boolean).join(", "),
                          80,
                        ) || t("admin.notAssigned")}
                        {" · "}
                        {formatDateTime(report.created_at, i18n.language)}
                      </p>
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Building2 className="h-3.5 w-3.5" aria-hidden />
                        {report.assigned_organization_name || t("admin.notAssigned")}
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
                  disabled={page <= 1 || listLoading}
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
                  disabled={!hasNext || listLoading}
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
          {!selectedId ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center p-8 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                  <ClipboardList className="h-6 w-6" aria-hidden />
                </span>
                <h2 className="mt-3 text-sm font-bold text-foreground">{t("admin.detailTitle")}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{t("admin.selectReport")}</p>
              </CardContent>
            </Card>
          ) : detailLoading && !detail ? (
            <Card>
              <CardContent className="p-6 text-sm text-muted-foreground">
                {t("common.loading")}
              </CardContent>
            </Card>
          ) : detailError ? (
            <Card>
              <CardContent className="p-6 text-sm text-destructive">{detailError}</CardContent>
            </Card>
          ) : detail ? (
            <ReportDetailPanel
              report={detail}
              partners={activePartners}
              assignOrg={assignOrg}
              assignNote={assignNote}
              assigning={assigning}
              notice={notice}
              onAssignOrgChange={setAssignOrg}
              onAssignNoteChange={setAssignNote}
              onAssign={assignReport}
            />
          ) : null}
        </aside>
      </section>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl", accent)}>
          {icon}
        </span>
        <div>
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="text-2xl font-extrabold leading-tight text-foreground">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function ReportDetailPanel({
  report,
  partners,
  assignOrg,
  assignNote,
  assigning,
  notice,
  onAssignOrgChange,
  onAssignNoteChange,
  onAssign,
}: {
  report: AdminReport;
  partners: PartnerOrganization[];
  assignOrg: string;
  assignNote: string;
  assigning: boolean;
  notice: Notice | null;
  onAssignOrgChange: (value: string) => void;
  onAssignNoteChange: (value: string) => void;
  onAssign: () => void;
}) {
  const { t, i18n } = useTranslation();

  return (
    <Card>
      <CardContent className="space-y-5 p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-sm font-bold tracking-wide text-foreground">
              {report.tracking_code}
            </span>
            <StatusBadge status={report.status} />
          </div>
          <h2 className="mt-2 text-lg font-extrabold tracking-tight text-foreground">
            {categoryLabel(t, report.category)}
          </h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            {[report.commune, report.province].filter(Boolean).join(", ") || "—"}
            <span aria-hidden>·</span>
            <CalendarClock className="h-3.5 w-3.5" aria-hidden />
            {formatDateTime(report.created_at, i18n.language)}
          </p>
        </div>

        <div className="rounded-lg bg-muted/40 p-3 text-sm leading-relaxed text-foreground">
          <p className="whitespace-pre-line">{report.description}</p>
        </div>

        <section>
          <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            {t("admin.reporter")}
          </h3>
          {report.is_anonymous ? (
            <p className="mt-1 text-sm font-medium text-foreground">{t("report.anonymousLabel")}</p>
          ) : (
            <div className="mt-1 space-y-1 text-sm">
              <p className="flex items-center gap-1.5 font-medium text-foreground">
                <UserRound className="h-4 w-4 text-muted-foreground" aria-hidden />
                {report.reporter_name || "—"}
              </p>
              {report.reporter_contact && (
                <p className="flex items-center gap-1.5 text-muted-foreground">
                  <Phone className="h-4 w-4" aria-hidden />
                  {report.reporter_contact}
                </p>
              )}
              <p
                className={cn(
                  "inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1",
                  report.consent_to_contact
                    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                    : "bg-muted text-muted-foreground ring-border",
                )}
              >
                {report.consent_to_contact ? t("admin.consentYes") : t("admin.consentNo")}
              </p>
            </div>
          )}
        </section>

        {report.evidences && report.evidences.length > 0 && (
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {t("admin.evidences")}
            </h3>
            <ul className="mt-1.5 space-y-1.5">
              {report.evidences.map((evidence) => (
                <li key={evidence.id}>
                  <EvidenceRow evidence={evidence} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            {t("admin.assignTitle")}
          </h3>
          <div className="mt-2 space-y-2">
            <Label htmlFor="assign-org" className="text-xs">
              {t("admin.assignTo")}
            </Label>
            <select
              id="assign-org"
              value={assignOrg}
              onChange={(event) => onAssignOrgChange(event.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">{t("admin.choosePartner")}</option>
              {partners.map((partner) => (
                <option key={partner.id} value={partner.id}>
                  {partner.name}
                </option>
              ))}
            </select>
            <Textarea
              value={assignNote}
              onChange={(event) => onAssignNoteChange(event.target.value)}
              placeholder={t("admin.assignNotePlaceholder")}
              rows={2}
              maxLength={2000}
              aria-label={t("admin.assignNote")}
            />
            <Button
              type="button"
              onClick={onAssign}
              disabled={!assignOrg || assigning}
              className="w-full"
            >
              <Send className="h-4 w-4" aria-hidden />
              {assigning ? t("admin.assigning") : t("admin.assignButton")}
            </Button>
          </div>

          <p className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <Building2 className="h-3.5 w-3.5" aria-hidden />
            {t("admin.assignedTo")} :{" "}
            <span className="font-semibold text-foreground">
              {report.assigned_organization_name || t("admin.notAssigned")}
            </span>
            {report.assigned_by_name && (
              <span className="text-muted-foreground">
                · {t("admin.assignedBy")} {report.assigned_by_name}
              </span>
            )}
          </p>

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

        {report.history && report.history.length > 0 && (
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {t("admin.history")}
            </h3>
            <ol className="mt-2 space-y-3 border-l pl-4">
              {report.history.map((item) => (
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
        )}
      </CardContent>
    </Card>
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
