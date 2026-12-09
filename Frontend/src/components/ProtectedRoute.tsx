import { useEffect, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";

import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/types";

interface ProtectedRouteProps {
  roles?: Role[];
  children: ReactNode;
}

/**
 * Garde de route côté client : vérifie la session JWT et le rôle.
 * - non connecté → /login
 * - rôle insuffisant → /
 */
export function ProtectedRoute({ roles, children }: ProtectedRouteProps) {
  const { user, loading, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  // Admin : uniquement `is_admin_mvugira` (via `isAdmin`), jamais `is_staff`.
  const roleAllowed = Boolean(
    user &&
    (!roles || roles.some((role) => (role === "ADMIN_MVUGIRA" ? isAdmin : user.role === role))),
  );

  useEffect(() => {
    if (loading) return;
    if (!user) {
      void navigate({ to: "/login" });
      return;
    }
    if (!roleAllowed) {
      void navigate({ to: "/" });
    }
  }, [loading, user, roleAllowed, navigate]);

  if (loading || !user || !roleAllowed) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
          {t("common.loading")}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
