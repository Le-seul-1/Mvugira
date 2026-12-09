import { useTranslation } from "react-i18next";
import { FileAudio, FileImage, FileText, FileVideo, Paperclip } from "lucide-react";
import { toast } from "sonner";

import { downloadEvidence } from "@/lib/evidence";
import type { Evidence } from "@/lib/types";

/** Télécharge une preuve avec le jeton : un lien `href` nu renverrait 401. */
export function EvidenceLink({ evidence, index }: { evidence: Evidence; index: number }) {
  const { t } = useTranslation();

  const Icon =
    evidence.media_type === "IMAGE"
      ? FileImage
      : evidence.media_type === "VIDEO"
        ? FileVideo
        : evidence.media_type === "AUDIO"
          ? FileAudio
          : FileText;

  const handleClick = async () => {
    if (!evidence.url) return;
    try {
      await downloadEvidence(evidence.url, `preuve-${index + 1}`);
    } catch {
      toast.error(t("evidence.downloadError"));
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      className="flex w-full items-center gap-2 rounded-md border bg-card px-2.5 py-1.5 text-left text-xs transition hover:bg-accent/50"
    >
      <Paperclip className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
      <Icon className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 flex-1 truncate font-medium text-foreground">
        {t("evidence.label", { n: index + 1 })}
      </span>
    </button>
  );
}
