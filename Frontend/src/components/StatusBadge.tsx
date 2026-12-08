import { useTranslation } from "react-i18next";

import type { ReportStatus } from "@/lib/types";

const STYLES: Record<ReportStatus, string> = {
  RECEIVED: "bg-slate-100 text-slate-700 ring-slate-200",
  IN_PROGRESS: "bg-amber-100 text-amber-800 ring-amber-200",
  REFERRED: "bg-sky-100 text-sky-800 ring-sky-200",
  CLOSED: "bg-emerald-100 text-emerald-800 ring-emerald-200",
};

export function StatusBadge({ status }: { status: ReportStatus }) {
  const { t } = useTranslation();
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${STYLES[status]}`}
    >
      {t(`status.${status}`)}
    </span>
  );
}
