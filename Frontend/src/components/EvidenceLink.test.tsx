import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { toast } from "sonner";
import { beforeAll, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";
import type { Evidence } from "@/lib/types";
import { server } from "@/test/server";
import { EvidenceLink } from "./EvidenceLink";

beforeAll(async () => {
  await i18n.changeLanguage("fr");
});

const evidence: Evidence = {
  id: 7,
  media_type: "IMAGE",
  size: 2048,
  metadata_stripped: true,
  url: "/api/partner/reports/3/evidence/abc/",
  created_at: "2026-12-09T08:00:00Z",
};

describe("EvidenceLink", () => {
  it("affiche « Preuve 1 » sous forme de bouton", () => {
    render(<EvidenceLink evidence={evidence} index={0} />);
    expect(screen.getByRole("button", { name: /Preuve 1/ })).toBeInTheDocument();
  });

  it("affiche un message d'erreur si la preuve n'est plus accessible (404)", async () => {
    const error = vi.spyOn(toast, "error");
    server.use(
      http.get("http://localhost:8000/api/partner/reports/3/evidence/abc/", () =>
        HttpResponse.json({ detail: "Not found" }, { status: 404 }),
      ),
    );
    render(<EvidenceLink evidence={evidence} index={0} />);

    await userEvent.click(screen.getByRole("button", { name: /Preuve 1/ }));

    await waitFor(() => expect(error).toHaveBeenCalledWith(i18n.t("evidence.downloadError")));
    expect(i18n.t("evidence.downloadError")).not.toBe("evidence.downloadError");
  });
});
