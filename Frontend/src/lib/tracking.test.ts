import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { API, server } from "@/test/server";
import {
  normalizeCode,
  rememberCodeForTracking,
  takeCodeForTracking,
  trackReport,
} from "./tracking";

const sample = {
  tracking_code: "MVG-AB12-CD34",
  status: "RECEIVED",
  handled_by_partner: false,
  created_at: "2026-12-09T08:00:00Z",
  updated_at: "2026-12-09T08:00:00Z",
  history: [],
};

describe("normalizeCode", () => {
  it("supprime les espaces et met en majuscules", () => {
    expect(normalizeCode("  mvg-ab12-cd34 ")).toBe("MVG-AB12-CD34");
  });
});

describe("trackReport", () => {
  it("envoie le code normalisé dans le corps d'un POST", async () => {
    let body: unknown = null;
    server.use(
      http.post(`${API}/public/reports/track/`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(sample);
      }),
    );

    const report = await trackReport(" mvg-ab12-cd34 ");

    expect(body).toEqual({ tracking_code: "MVG-AB12-CD34" });
    expect(report.tracking_code).toBe("MVG-AB12-CD34");
  });
});

describe("rememberCodeForTracking / takeCodeForTracking", () => {
  it("rend le code une seule fois, sans stockage navigateur", () => {
    rememberCodeForTracking("MVG-AB12-CD34");

    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(takeCodeForTracking()).toBe("MVG-AB12-CD34");
    expect(takeCodeForTracking()).toBeNull();
  });
});
