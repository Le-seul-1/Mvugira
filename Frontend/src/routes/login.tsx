import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Loader2, Lock, ShieldCheck } from "lucide-react";

import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { AuthUser } from "@/lib/types";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [{ title: "Connexion — Mvugira" }],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { t } = useTranslation();
  const { user, loading: authLoading, login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const destinationFor = (account: AuthUser): "/admin" | "/partner" | "/" =>
    account.is_admin_mvugira ? "/admin" : account.role === "PARTNER" ? "/partner" : "/";

  useEffect(() => {
    if (authLoading || !user) return;
    void navigate({ to: destinationFor(user) });
  }, [authLoading, user, navigate]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const loggedIn = await login(username.trim(), password);
      await navigate({ to: destinationFor(loggedIn) });
    } catch (err) {
      setError(apiErrorMessage(err, t("auth.error")));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-gradient-to-b from-primary/10 via-background to-background">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <ShieldCheck className="h-5 w-5" aria-hidden />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-base font-extrabold tracking-tight text-foreground">
              {t("common.appName")}
            </span>
            <span className="text-[11px] font-medium text-muted-foreground">
              {t("common.tagline")}
            </span>
          </span>
        </Link>
        <LanguageSwitcher />
      </div>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <Card className="w-full max-w-md shadow-lg">
          <CardContent className="p-6 sm:p-8">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary">
              <Lock className="h-6 w-6" aria-hidden />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-foreground">
              {t("auth.title")}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">{t("auth.subtitle")}</p>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">{t("auth.username")}</Label>
                <Input
                  id="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  autoCapitalize="none"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">{t("auth.password")}</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
                >
                  {error}
                </p>
              )}

              <Button type="submit" disabled={submitting} className="w-full" size="lg">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    {t("auth.signingIn")}
                  </>
                ) : (
                  t("auth.signIn")
                )}
              </Button>
            </form>

            <p className="mt-4 text-center text-xs text-muted-foreground">{t("auth.staffOnly")}</p>

            <div className="mt-6 border-t pt-4 text-center">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                {t("auth.backHome")}
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
