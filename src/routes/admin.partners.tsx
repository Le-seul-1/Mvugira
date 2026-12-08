import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Users,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, apiErrorMessage } from "@/lib/api";
import { PROVINCES } from "@/lib/burundi";
import { PARTNER_KINDS } from "@/lib/reportOptions";
import type { Paginated, PartnerOrganization } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/partners")({
  head: () => ({
    meta: [{ title: "Organisations partenaires — Mvugira" }],
  }),
  component: PartnersPage,
});

type Notice = { kind: "ok" | "error"; text: string };

interface FormState {
  name: string;
  kind: string;
  province: string;
  contact_email: string;
  contact_phone: string;
  description: string;
}

const EMPTY_FORM: FormState = {
  name: "",
  kind: "NGO",
  province: "",
  contact_email: "",
  contact_phone: "",
  description: "",
};

function PartnersPage() {
  const { t } = useTranslation();

  const [partners, setPartners] = useState<PartnerOrganization[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get<Paginated<PartnerOrganization>>("/admin/partners/", {
        params: { page_size: 100 },
      })
      .then(({ data }) => {
        if (!cancelled) setPartners(data.results);
      })
      .catch((error) => {
        if (!cancelled) setListError(apiErrorMessage(error, t("errors.generic")));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [t]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return partners;
    return partners.filter((partner) =>
      [partner.name, partner.province, partner.description].join(" ").toLowerCase().includes(term),
    );
  }, [partners, search]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const createPartner = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) return;
    setCreating(true);
    setFormError(null);
    setNotice(null);
    try {
      const { data } = await api.post<PartnerOrganization>("/admin/partners/", {
        name: form.name.trim(),
        kind: form.kind,
        province: form.province,
        contact_email: form.contact_email.trim(),
        contact_phone: form.contact_phone.trim(),
        description: form.description.trim(),
        is_active: true,
      });
      setPartners((current) => [data, ...current]);
      setForm(EMPTY_FORM);
      setShowForm(false);
      setNotice({ kind: "ok", text: t("admin.partnerCreated") });
    } catch (error) {
      setFormError(apiErrorMessage(error, t("admin.partnerCreateError")));
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (partner: PartnerOrganization) => {
    setTogglingId(partner.id);
    setNotice(null);
    try {
      const { data } = await api.patch<PartnerOrganization>(`/admin/partners/${partner.id}/`, {
        is_active: !partner.is_active,
      });
      setPartners((current) => current.map((item) => (item.id === data.id ? data : item)));
      setNotice({ kind: "ok", text: t("admin.partnerUpdated") });
    } catch (error) {
      setNotice({ kind: "error", text: apiErrorMessage(error, t("errors.generic")) });
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {t("admin.partnersTitle")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("admin.subtitle")}</p>
        </div>
        <Button
          onClick={() => setShowForm((value) => !value)}
          variant={showForm ? "outline" : "default"}
        >
          {showForm ? (
            <X className="h-4 w-4" aria-hidden />
          ) : (
            <Plus className="h-4 w-4" aria-hidden />
          )}
          {showForm ? t("common.cancel") : t("admin.newPartner")}
        </Button>
      </header>

      {notice && (
        <p
          role="status"
          className={cn(
            "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium",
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

      {showForm && (
        <Card>
          <CardContent className="p-5">
            <h2 className="text-base font-bold text-foreground">{t("admin.newPartner")}</h2>
            <form onSubmit={createPartner} className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="partner-name">
                  {t("admin.partnerName")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="partner-name"
                  value={form.name}
                  onChange={(event) => setField("name", event.target.value)}
                  maxLength={180}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="partner-kind">{t("admin.partnerKind")}</Label>
                <select
                  id="partner-kind"
                  value={form.kind}
                  onChange={(event) => setField("kind", event.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {PARTNER_KINDS.map((kind) => (
                    <option key={kind.id} value={kind.id}>
                      {t(kind.labelKey)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="partner-province">{t("admin.partnerProvince")}</Label>
                <select
                  id="partner-province"
                  value={form.province}
                  onChange={(event) => setField("province", event.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="">—</option>
                  {PROVINCES.map((province) => (
                    <option key={province} value={province}>
                      {province}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="partner-email">{t("admin.partnerEmail")}</Label>
                <Input
                  id="partner-email"
                  type="email"
                  value={form.contact_email}
                  onChange={(event) => setField("contact_email", event.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="partner-phone">{t("admin.partnerPhone")}</Label>
                <Input
                  id="partner-phone"
                  value={form.contact_phone}
                  onChange={(event) => setField("contact_phone", event.target.value)}
                  maxLength={40}
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="partner-description">{t("admin.partnerDescription")}</Label>
                <Textarea
                  id="partner-description"
                  value={form.description}
                  onChange={(event) => setField("description", event.target.value)}
                  rows={3}
                />
              </div>

              {formError && (
                <p role="alert" className="text-sm font-medium text-destructive sm:col-span-2">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  {t("common.cancel")}
                </Button>
                <Button type="submit" disabled={creating || !form.name.trim()}>
                  <Plus className="h-4 w-4" aria-hidden />
                  {creating ? t("admin.creating") : t("admin.createPartner")}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("admin.partnerSearch")}
              className="pl-8"
              aria-label={t("common.search")}
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {t("admin.partnerCount", { count: filtered.length })}
          </p>
        </CardContent>
      </Card>

      {listError ? (
        <Card>
          <CardContent className="p-6 text-sm text-destructive">{listError}</CardContent>
        </Card>
      ) : loading ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            {t("common.loading")}
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            {t("admin.noPartners")}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((partner) => (
            <Card key={partner.id} className={cn(!partner.is_active && "opacity-70")}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Building2 className="h-5 w-5" aria-hidden />
                    </span>
                    <div>
                      <h2 className="text-sm font-bold leading-tight text-foreground">
                        {partner.name}
                      </h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {t(`admin.kind.${partner.kind}`)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1",
                      partner.is_active
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                        : "bg-muted text-muted-foreground ring-border",
                    )}
                  >
                    {partner.is_active ? t("admin.partnerActive") : t("common.no")}
                  </span>
                </div>

                {partner.description && (
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {partner.description}
                  </p>
                )}

                <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
                  {partner.province && (
                    <li className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" aria-hidden />
                      {partner.province}
                    </li>
                  )}
                  {partner.contact_email && (
                    <li className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5" aria-hidden />
                      <a
                        href={`mailto:${partner.contact_email}`}
                        className="truncate hover:underline"
                      >
                        {partner.contact_email}
                      </a>
                    </li>
                  )}
                  {partner.contact_phone && (
                    <li className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5" aria-hidden />
                      {partner.contact_phone}
                    </li>
                  )}
                  <li className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" aria-hidden />
                    {t("admin.partnerMembers")} : {partner.members_count}
                  </li>
                </ul>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4 w-full"
                  disabled={togglingId === partner.id}
                  onClick={() => void toggleActive(partner)}
                >
                  {partner.is_active ? t("admin.toggleActive") : t("admin.partnerActive")}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
