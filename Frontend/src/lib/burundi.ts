import raw from "@/data/burundi.json";

type BurundiMap = Record<string, Record<string, Record<string, string[]>>>;

const dataset = raw as BurundiMap;

/** Provinces du Burundi, triées alphabétiquement. */
export const PROVINCES: string[] = Object.keys(dataset).sort((a, b) => a.localeCompare(b));

/** Communes d'une province donnée. */
export function communesFor(province: string): string[] {
  const communes = dataset[province];
  if (!communes) return [];
  return Object.keys(communes).sort((a, b) => a.localeCompare(b));
}
