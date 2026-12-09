import { StrictMode } from "react";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";
import { rememberCodeForTracking } from "@/lib/tracking";
import { API, server } from "@/test/server";
import { ReportSuccess } from "./report";
import { TrackPage } from "./track";

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ user: null, loading: false, isAdmin: false, isPartner: false }),
}));

beforeAll(async () => {
  await i18n.changeLanguage("fr");
});

const CODE = "MVG-AB12-CD34";

function renderApp(initialPath: string) {
  const rootRoute = createRootRoute();
  const routes = [
    createRoute({
      getParentRoute: () => rootRoute,
      path: "/",
      component: () => <ReportSuccess trackingCode={CODE} />,
    }),
    createRoute({ getParentRoute: () => rootRoute, path: "/track", component: TrackPage }),
    createRoute({ getParentRoute: () => rootRoute, path: "/report", component: () => null }),
  ];
  const history = createMemoryHistory({ initialEntries: [initialPath] });
  const router = createRouter({ routeTree: rootRoute.addChildren(routes), history });
  // StrictMode : les initialiseurs sont appelés deux fois en dev, le code
  // mémorisé (lu une seule fois) doit quand même être prérempli.
  render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
  return { router, history };
}

function trackHandler(payload: Record<string, unknown>) {
  return http.post(`${API}/public/reports/track/`, () =>
    HttpResponse.json({
      tracking_code: CODE,
      status: "IN_PROGRESS",
      handled_by_partner: true,
      created_at: "2026-12-09T08:00:00Z",
      updated_at: "2026-12-09T09:00:00Z",
      history: [
        { status: "RECEIVED", at: "2026-12-09T08:00:00Z", message: "" },
        {
          status: "IN_PROGRESS",
          at: "2026-12-09T09:00:00Z",
          message: "Nous avons bien reçu votre signalement.",
        },
      ],
      ...payload,
    }),
  );
}

describe("page de suivi", () => {
  it("préremplit le code mémorisé, lance la recherche et affiche le message et la prise en charge", async () => {
    server.use(trackHandler({}));
    rememberCodeForTracking(CODE);

    renderApp("/track");

    expect(await screen.findByText("Nous avons bien reçu votre signalement.")).toBeInTheDocument();
    expect(screen.getByLabelText("Code de suivi")).toHaveValue(CODE);
    expect(screen.getByText(i18n.t("track.handledByPartner"))).toBeInTheDocument();
  });

  it("affiche le message « introuvable » sur une réponse 404", async () => {
    server.use(
      http.post(`${API}/public/reports/track/`, () =>
        HttpResponse.json({ detail: "Not found." }, { status: 404 }),
      ),
    );
    const user = userEvent.setup();
    renderApp("/track");

    await user.type(await screen.findByLabelText("Code de suivi"), "MVG-ZZZZ-ZZZZ");
    await user.click(screen.getByRole("button", { name: /rechercher/i }));

    expect(
      await screen.findByText("Aucun signalement ne correspond à ce code."),
    ).toBeInTheDocument();
  });
});

describe("écran de succès du signalement", () => {
  it("ouvre le suivi sans jamais mettre le code dans l'URL", async () => {
    server.use(trackHandler({}));
    const user = userEvent.setup();
    const { history } = renderApp("/");

    const link = await screen.findByRole("link", { name: i18n.t("report.viewTracking") });
    expect(link.getAttribute("href")).not.toContain("MVG-");

    await user.click(link);

    expect(await screen.findByText("Nous avons bien reçu votre signalement.")).toBeInTheDocument();
    expect(screen.getByLabelText("Code de suivi")).toHaveValue(CODE);
    expect(history.location.href).not.toContain("MVG-");
  });
});
