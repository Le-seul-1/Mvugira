import { useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  Copy,
  FileWarning,
  GraduationCap,
  HeartHandshake,
  Image as ImageIcon,
  MessageSquareWarning,
  MoreHorizontal,
  Paperclip,
  Scale,
  ShieldAlert,
  ShieldCheck,
  School,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";

import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, apiErrorMessage } from "@/lib/api";
import { communesFor, PROVINCES } from "@/lib/burundi";
import { CATEGORY_OPTIONS, SECTOR_OPTIONS } from "@/lib/reportOptions";
import { rememberCodeForTracking } from "@/lib/tracking";
import type { Sector, TrackingReport } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/report")({
  head: () => ({
    meta: [{ title: "Signaler un abus — Mvugira" }],
  }),
  component: ReportPage,
});

const MAX_FILES = 10;
const MAX_FILE_SIZE = 25 * 1024 * 1024;
const TOTAL_STEPS = 4;

const CATEGORY_ICONS = {
  HARCELEMENT: MessageSquareWarning,
  VIOLENCE_PHYSIQUE: ShieldAlert,
  VIOLENCE_SEXUELLE: ShieldAlert,
  VIOLENCE_PSYCHOLOGIQUE: HeartHandshake,
  VIOLENCE_ECONOMIQUE: Users,
  ABUS_DE_POUVOIR: Scale,
  MARIAGE_FORCE_PRECOCE: Users,
  AUTRE: MoreHorizontal,
} as const;

const SECTOR_ICONS = {
  SCHOOL: School,
  ACADEMIC: GraduationCap,
  PROFESSIONAL: Briefcase,
  RELIGIOUS: HeartHandshake,
  COMMUNITY: Users,
  OTHER: MoreHorizontal,
} as const;

function ReportPage() {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(0);
  const [category, setCategory] = useState("");
  const [sector, setSector] = useState<Sector | "">("");
  const [description, setDescription] = useState("");
  const [province, setProvince] = useState("");
  const [commune, setCommune] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [anonymous, setAnonymous] = useState(true);
  const [fullName, setFullName] = useState("");
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [trackingCode, setTrackingCode] = useState<string | null>(null);

  const communes = useMemo(() => communesFor(province), [province]);

  const categoryLabel = (id: string) => t(`report.category.${id}`);
  const sectorLabel = (id: string) => t(`sector.${id}`);

  const validateStep = (): string | null => {
    if (step === 0 && !category) return t("report.categoryLead");
    if (step === 1 && !sector) return t("report.sectorLead");
    if (step === 2) {
      if (!description.trim()) return t("report.errorDescription");
      if (!province) return t("report.errorProvince");
      if (!commune) return t("report.errorCommune");
    }
    if (step === 3 && !anonymous && !fullName.trim()) return t("report.errorName");
    return null;
  };

  const goNext = () => {
    const message = validateStep();
    if (message) {
      setError(message);
      return;
    }
    setError(null);
    setStep((current) => Math.min(current + 1, TOTAL_STEPS - 1));
  };

  const goBack = () => {
    setError(null);
    setStep((current) => Math.max(current - 1, 0));
  };

  const onFilesSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!selected.length) return;

    const next = [...files];
    for (const file of selected) {
      if (next.length >= MAX_FILES) {
        setError(t("report.errorFileCount", { count: MAX_FILES }));
        break;
      }
      if (file.size > MAX_FILE_SIZE) {
        setError(t("report.errorFileSize", { name: file.name }));
        continue;
      }
      next.push(file);
    }
    setFiles(next);
  };

  const removeFile = (index: number) => {
    setFiles((current) => current.filter((_, i) => i !== index));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const message = validateStep();
    if (message) {
      setError(message);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const form = new FormData();
      form.append("is_anonymous", String(anonymous));
      form.append("sector", sector);
      form.append("category", category);
      form.append("description", description.trim());
      form.append("province", province);
      form.append("commune", commune);

      if (!anonymous) {
        form.append("reporter_name", fullName.trim());
        form.append("reporter_contact", contact.trim());
        form.append("consent_to_contact", String(consent && Boolean(contact.trim())));
      } else {
        form.append("consent_to_contact", "false");
      }

      files.forEach((file) => form.append("evidences", file));

      const { data } = await api.post<TrackingReport>("/public/reports/", form);
      setTrackingCode(data.tracking_code);
    } catch (err) {
      setError(apiErrorMessage(err, t("report.errorSend")));
    } finally {
      setSubmitting(false);
    }
  };

  if (trackingCode) {
    return <ReportSuccess trackingCode={trackingCode} />;
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <AppHeader />
      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {t("report.step", { current: step + 1, total: TOTAL_STEPS })}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {t("report.title")}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("report.lead")}</p>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
            />
          </div>
        </div>

        <form onSubmit={submit}>
          <Card>
            <CardContent className="p-5 sm:p-7">
              {step === 0 && (
                <StepSection title={t("report.categoryTitle")} lead={t("report.categoryLead")}>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {CATEGORY_OPTIONS.map((option) => {
                      const Icon =
                        CATEGORY_ICONS[option.id as keyof typeof CATEGORY_ICONS] ?? ShieldAlert;
                      return (
                        <ChoiceCard
                          key={option.id}
                          selected={category === option.id}
                          onSelect={() => setCategory(option.id)}
                          icon={<Icon className="h-5 w-5" aria-hidden />}
                          label={t(option.labelKey)}
                        />
                      );
                    })}
                  </div>
                </StepSection>
              )}

              {step === 1 && (
                <StepSection title={t("report.sectorTitle")} lead={t("report.sectorLead")}>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {SECTOR_OPTIONS.map((option) => {
                      const Icon = SECTOR_ICONS[option.id] ?? MoreHorizontal;
                      return (
                        <ChoiceCard
                          key={option.id}
                          selected={sector === option.id}
                          onSelect={() => setSector(option.id)}
                          icon={<Icon className="h-5 w-5" aria-hidden />}
                          label={t(option.labelKey)}
                        />
                      );
                    })}
                  </div>
                </StepSection>
              )}

              {step === 2 && (
                <StepSection title={t("report.detailsTitle")} lead={t("report.detailsLead")}>
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="description">{t("report.description")}</Label>
                      <Textarea
                        id="description"
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                        placeholder={t("report.descriptionPlaceholder")}
                        rows={5}
                        maxLength={5000}
                        required
                      />
                      <p className="text-right text-xs text-muted-foreground">
                        {description.length} / 5000
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="province">{t("report.province")}</Label>
                        <select
                          id="province"
                          value={province}
                          onChange={(event) => {
                            setProvince(event.target.value);
                            setCommune("");
                          }}
                          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          required
                        >
                          <option value="">{t("report.chooseProvince")}</option>
                          {PROVINCES.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="commune">{t("report.commune")}</Label>
                        <select
                          id="commune"
                          value={commune}
                          onChange={(event) => setCommune(event.target.value)}
                          disabled={!province}
                          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-60"
                          required
                        >
                          <option value="">
                            {province ? t("report.chooseCommune") : t("report.chooseProvinceFirst")}
                          </option>
                          {communes.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="evidences">{t("report.evidences")}</Label>
                      <p className="text-xs text-muted-foreground">{t("report.evidencesHint")}</p>
                      <input
                        ref={fileInputRef}
                        id="evidences"
                        type="file"
                        multiple
                        accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
                        onChange={onFilesSelected}
                        className="sr-only"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <Paperclip className="h-4 w-4" aria-hidden />
                          {t("report.addFiles")}
                        </Button>
                        <span className="text-xs text-muted-foreground">
                          {files.length
                            ? t("report.filesSelected", { count: files.length })
                            : t("report.noFiles")}
                        </span>
                      </div>
                      {files.length > 0 && (
                        <ul className="mt-2 space-y-1.5">
                          {files.map((file, index) => (
                            <li
                              key={`${file.name}-${index}`}
                              className="flex items-center gap-2 rounded-md border bg-muted/40 px-2.5 py-1.5 text-xs"
                            >
                              <ImageIcon
                                className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                                aria-hidden
                              />
                              <span className="min-w-0 flex-1 truncate text-foreground">
                                {file.name}
                              </span>
                              <span className="shrink-0 text-muted-foreground">
                                {(file.size / (1024 * 1024)).toFixed(1)} Mo
                              </span>
                              <button
                                type="button"
                                onClick={() => removeFile(index)}
                                className="shrink-0 rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                aria-label={`${t("report.remove")} ${file.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </StepSection>
              )}

              {step === 3 && (
                <StepSection title={t("report.identityTitle")} lead={t("report.identityLead")}>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <ChoiceCard
                      selected={anonymous}
                      onSelect={() => setAnonymous(true)}
                      icon={<ShieldCheck className="h-5 w-5" aria-hidden />}
                      label={t("report.anonymous")}
                      description={t("report.anonymousDesc")}
                    />
                    <ChoiceCard
                      selected={!anonymous}
                      onSelect={() => setAnonymous(false)}
                      icon={<UserRound className="h-5 w-5" aria-hidden />}
                      label={t("report.identified")}
                      description={t("report.identifiedDesc")}
                    />
                  </div>

                  {!anonymous && (
                    <div className="mt-5 space-y-4 rounded-xl border bg-muted/30 p-4">
                      <div className="space-y-2">
                        <Label htmlFor="fullName">
                          {t("report.fullName")} <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id="fullName"
                          value={fullName}
                          onChange={(event) => setFullName(event.target.value)}
                          autoComplete="name"
                          maxLength={180}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="contact">
                          {t("report.contact")}{" "}
                          <span className="text-xs font-normal text-muted-foreground">
                            ({t("common.optional")})
                          </span>
                        </Label>
                        <Input
                          id="contact"
                          value={contact}
                          onChange={(event) => setContact(event.target.value)}
                          placeholder={t("report.contactPlaceholder")}
                          autoComplete="tel"
                          maxLength={180}
                        />
                      </div>
                      <label className="flex items-start gap-2.5 text-sm">
                        <input
                          type="checkbox"
                          checked={consent}
                          onChange={(event) => setConsent(event.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                        />
                        <span>
                          <span className="font-medium text-foreground">{t("report.consent")}</span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {t("report.consentDesc")}
                          </span>
                        </span>
                      </label>
                    </div>
                  )}

                  <div className="mt-6 rounded-xl border bg-card p-4">
                    <h3 className="text-sm font-bold text-foreground">
                      {t("report.summaryTitle")}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">{t("report.summaryLead")}</p>
                    <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                      <SummaryItem
                        label={t("report.summaryCategory")}
                        value={categoryLabel(category)}
                      />
                      <SummaryItem label={t("report.summarySector")} value={sectorLabel(sector)} />
                      <SummaryItem
                        label={t("report.summaryLocation")}
                        value={`${commune}, ${province}`}
                      />
                      <SummaryItem label={t("report.summaryFiles")} value={String(files.length)} />
                      <SummaryItem
                        label={t("report.summaryIdentity")}
                        value={anonymous ? t("report.anonymousLabel") : t("report.identifiedLabel")}
                      />
                    </dl>
                    <div className="mt-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("report.summaryDescription")}
                      </p>
                      <p className="mt-1 whitespace-pre-line rounded-lg bg-muted/40 p-3 text-sm text-foreground">
                        {description.trim()}
                      </p>
                    </div>
                    <p className="mt-3 text-xs text-muted-foreground">{t("report.evidenceNote")}</p>
                  </div>
                </StepSection>
              )}

              {error && (
                <p
                  role="alert"
                  className="mt-5 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
                >
                  {error}
                </p>
              )}

              <div className="mt-7 flex items-center justify-between gap-3 border-t pt-5">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={goBack}
                  disabled={step === 0 || submitting}
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden />
                  {t("common.previous")}
                </Button>

                {step < TOTAL_STEPS - 1 ? (
                  <Button type="button" onClick={goNext}>
                    {t("common.next")}
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Button>
                ) : (
                  <Button type="submit" disabled={submitting} className="min-w-40">
                    {submitting ? (
                      t("report.sending")
                    ) : (
                      <>
                        <Check className="h-4 w-4" aria-hidden />
                        {t("report.send")}
                      </>
                    )}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </form>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
          <FileWarning className="h-3.5 w-3.5" aria-hidden />
          {t("home.confidential")}
        </p>
      </main>
    </div>
  );
}

/**
 * Écran affiché après l'envoi. Le lien vers le suivi transmet le code en mémoire
 * (jamais dans l'URL, pour qu'il ne reste pas dans l'historique du navigateur).
 */
export function ReportSuccess({ trackingCode }: { trackingCode: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    if (!trackingCode) return;
    try {
      await navigator.clipboard.writeText(trackingCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <AppHeader />
      <main className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 sm:py-16">
        <Card className="border-primary/20 shadow-lg">
          <CardContent className="p-6 sm:p-10">
            <div className="flex flex-col items-center text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                <CheckCircle2 className="h-8 w-8" aria-hidden />
              </span>
              <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-foreground">
                {t("report.successTitle")}
              </h1>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                {t("report.successText")}
              </p>
            </div>

            <div className="mt-8 rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 p-5 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t("report.trackingCode")}
              </p>
              <p className="mt-2 select-all font-mono text-2xl font-extrabold tracking-widest text-primary sm:text-3xl">
                {trackingCode}
              </p>
              <Button type="button" variant="outline" onClick={copyCode} className="mt-3">
                <Copy className="h-4 w-4" aria-hidden />
                {copied ? t("common.copied") : t("report.copyCode")}
              </Button>
            </div>

            <p className="mt-4 text-center text-xs text-muted-foreground">
              {t("report.evidenceNote")}
            </p>

            <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button asChild size="lg">
                <Link to="/track" onClick={() => rememberCodeForTracking(trackingCode)}>
                  {t("report.viewTracking")}
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/">{t("report.goHome")}</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

function StepSection({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="text-lg font-bold tracking-tight text-foreground">{title}</h2>
      <p className="mb-4 mt-1 text-sm text-muted-foreground">{lead}</p>
      {children}
    </section>
  );
}

function ChoiceCard({
  selected,
  onSelect,
  icon,
  label,
  description,
}: {
  selected: boolean;
  onSelect: () => void;
  icon: ReactNode;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition",
        selected
          ? "border-primary bg-primary/5 ring-2 ring-primary/30"
          : "border-border bg-card hover:border-primary/40 hover:bg-accent/40",
      )}
    >
      <span
        className={cn(
          "grid h-10 w-10 shrink-0 place-items-center rounded-lg",
          selected ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-foreground">{label}</span>
        {description && (
          <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
            {description}
          </span>
        )}
      </span>
      {selected && <Check className="ml-auto h-4 w-4 shrink-0 text-primary" aria-hidden />}
    </button>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 font-medium text-foreground">{value || "—"}</dd>
    </div>
  );
}
