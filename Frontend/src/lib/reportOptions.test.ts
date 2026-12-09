import { describe, expect, it } from "vitest";

import { en } from "@/locales/en";
import { fr } from "@/locales/fr";
import { rn } from "@/locales/rn";
import { CATEGORY_OPTIONS } from "./reportOptions";

const BACKEND_CODES = [
  "HARCELEMENT",
  "VIOLENCE_PHYSIQUE",
  "VIOLENCE_SEXUELLE",
  "VIOLENCE_PSYCHOLOGIQUE",
  "VIOLENCE_ECONOMIQUE",
  "ABUS_DE_POUVOIR",
  "MARIAGE_FORCE_PRECOCE",
  "AUTRE",
];

function lookup(resource: unknown, key: string): unknown {
  return key
    .split(".")
    .reduce<unknown>(
      (node, part) =>
        node && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined,
      resource,
    );
}

describe("CATEGORY_OPTIONS", () => {
  it("utilise exactement les 8 codes de VBG du backend, dans l'ordre", () => {
    expect(CATEGORY_OPTIONS.map((o) => o.id)).toEqual(BACKEND_CODES);
  });

  it("utilise la clé report.category.<CODE>", () => {
    for (const option of CATEGORY_OPTIONS) {
      expect(option.labelKey).toBe(`report.category.${option.id}`);
    }
  });

  it.each([
    ["fr", fr],
    ["en", en],
    ["rn", rn],
  ])("a un libellé non vide pour chaque code en %s", (_lang, resource) => {
    for (const option of CATEGORY_OPTIONS) {
      const label = lookup(resource, option.labelKey);
      expect(typeof label, option.labelKey).toBe("string");
      expect((label as string).trim(), option.labelKey).not.toBe("");
    }
  });
});
