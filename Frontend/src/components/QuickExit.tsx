import { useTranslation } from "react-i18next";
import { LogOut } from "lucide-react";

const QUICK_EXIT_URL =
  (import.meta.env.VITE_QUICK_EXIT_URL as string | undefined) ?? "https://www.google.com";

/**
 * Bouton de sortie rapide permanent.
 * Remplace l'historique courant par une page neutre et efface le brouillon local.
 */
export function QuickExit({ className = "" }: { className?: string }) {
  const { t } = useTranslation();

  const exit = () => {
    try {
      localStorage.removeItem("mvugira.reportDraft");
      sessionStorage.clear();
    } catch {
      // Ignore les erreurs de stockage (navigation privée, etc.).
    }
    window.location.replace(QUICK_EXIT_URL);
  };

  return (
    <button
      type="button"
      onClick={exit}
      className={`fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-3 text-sm font-semibold text-white shadow-lg ring-2 ring-white/70 transition hover:bg-red-700 focus:outline-none focus-visible:ring-4 ${className}`}
      aria-label={t("common.quickExit")}
      title={t("common.quickExit")}
    >
      <LogOut className="h-4 w-4" aria-hidden />
      {t("common.quickExit")}
    </button>
  );
}
