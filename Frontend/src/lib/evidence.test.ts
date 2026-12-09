import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { setAccessToken } from "./api";
import { API_ORIGIN, downloadEvidence } from "./evidence";
import { server } from "@/test/server";

afterEach(() => {
  setAccessToken(null);
  vi.restoreAllMocks();
});

describe("downloadEvidence", () => {
  it("résout le chemin sur l'origine de l'API et envoie le jeton", async () => {
    expect(API_ORIGIN).toBe("http://localhost:8000");
    setAccessToken("tok");
    let authorization: string | null = null;
    server.use(
      http.get("http://localhost:8000/api/partner/reports/3/evidence/abc/", ({ request }) => {
        authorization = request.headers.get("Authorization");
        return new HttpResponse(new Blob(["data"], { type: "image/jpeg" }), {
          headers: { "Content-Type": "image/jpeg" },
        });
      }),
    );
    const createObjectURL = vi.fn(() => "blob:fake");
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    await downloadEvidence("/api/partner/reports/3/evidence/abc/", "preuve-1");

    expect(authorization).toBe("Bearer tok");
    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:fake");
  });
});
