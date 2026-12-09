import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { api, getAccessToken, setAccessToken } from "./api";
import { API, server } from "@/test/server";

afterEach(() => {
  setAccessToken(null);
  vi.restoreAllMocks();
});

describe("jeton d'accès en mémoire", () => {
  it("ne touche jamais au stockage du navigateur", () => {
    setAccessToken("abc");
    expect(getAccessToken()).toBe("abc");
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });
});

describe("intercepteur 401", () => {
  it("ne renouvelle qu'une fois pour deux requêtes simultanées, puis les rejoue", async () => {
    setAccessToken("old");
    let refreshCalls = 0;
    server.use(
      http.post(`${API}/auth/token/refresh/`, async () => {
        refreshCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
        return HttpResponse.json({ access: "new" });
      }),
      http.get(`${API}/partner/reports/`, ({ request }) =>
        request.headers.get("Authorization") === "Bearer new"
          ? HttpResponse.json({ ok: true })
          : HttpResponse.json({ detail: "expired" }, { status: 401 }),
      ),
    );

    const [a, b] = await Promise.all([api.get("/partner/reports/"), api.get("/partner/reports/")]);

    expect(refreshCalls).toBe(1);
    expect(a.data).toEqual({ ok: true });
    expect(b.data).toEqual({ ok: true });
    expect(getAccessToken()).toBe("new");
  });

  it("efface le jeton et renvoie vers /login si le renouvellement échoue", async () => {
    setAccessToken("old");
    const replace = vi.fn();
    vi.spyOn(window, "location", "get").mockReturnValue({
      ...window.location,
      pathname: "/partner",
      replace,
    } as Location);
    server.use(
      http.post(`${API}/auth/token/refresh/`, () =>
        HttpResponse.json({ detail: "invalid" }, { status: 401 }),
      ),
      http.get(`${API}/partner/reports/`, () =>
        HttpResponse.json({ detail: "expired" }, { status: 401 }),
      ),
    );

    await expect(api.get("/partner/reports/")).rejects.toBeTruthy();

    expect(getAccessToken()).toBeNull();
    expect(replace).toHaveBeenCalledWith("/login");
  });
});

describe("purge de l'ancien stockage", () => {
  it("supprime les anciennes clés au chargement du module", async () => {
    localStorage.setItem("mvugira.access", "a");
    localStorage.setItem("mvugira.refresh", "x");
    localStorage.setItem("mvugira.user", "{}");
    vi.resetModules();

    await import("./api");

    expect(localStorage.getItem("mvugira.access")).toBeNull();
    expect(localStorage.getItem("mvugira.refresh")).toBeNull();
    expect(localStorage.getItem("mvugira.user")).toBeNull();
  });
});
