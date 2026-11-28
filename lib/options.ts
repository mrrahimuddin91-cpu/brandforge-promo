// BrandForge Promo — configurator options (v6).
// Admin-configurable in /admin/options, stored in this browser
// (localStorage) until Medusa moves settings to the server.
// The configurator reads THIS store — the hardcoded lists in
// lib/data.ts are only the seed (first-load defaults), never the
// source of truth at runtime.
//
// NOTE: this file must stay free of React hooks — the Stripe server
// route imports seedConfigOptions() from here. The live hook lives in
// lib/useOptions.ts.

import {
  ATTACHMENTS,
  BAND_COLOURS,
  IMPRINT_COLOURS,
  LENGTHS,
  WIDTHS,
} from "./data";

export const OPTIONS_KEY = "brandforge_options_v1";
export const OPTIONS_CHANGED_EVENT = "brandforge-options-changed";

export const OPTION_GROUPS = [
  { key: "lengths", label: "Lengths", hint: "e.g. 30 in, 36 in, 42 in, 48 in" },
  { key: "widths", label: "Widths", hint: "Width of the band — add-on is per unit" },
  { key: "attachments", label: "Attachments", hint: "Clip / hook / holder at the end" },
  { key: "bandColours", label: "Band colours", hint: "Colour of the lanyard band" },
  { key: "imprintColours", label: "Imprint colours", hint: "Colour of the printed logo / text" },
] as const;

export type OptionGroupKey = (typeof OPTION_GROUPS)[number]["key"];

export type ConfigOption = {
  id: string;
  group: OptionGroupKey;
  /** Display label, e.g. "36 in", '3/4"', "Carabiner", "Navy". */
  label: string;
  /** Extra charge per unit in USD (0 for most options). */
  add: number;
  /** Hex colour for colour groups, e.g. "#1e3a5f". Empty for other groups. */
  hex: string;
  active: boolean;
  sortOrder: number;
};

function slugifyId(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Seeded from the launch values in lib/data.ts (v1–v5 hardcoded lists). */
export function seedConfigOptions(): ConfigOption[] {
  const out: ConfigOption[] = [];
  LENGTHS.forEach((label, i) =>
    out.push({ id: `length-${slugifyId(label)}`, group: "lengths", label, add: 0, hex: "", active: true, sortOrder: i + 1 }),
  );
  WIDTHS.forEach((w, i) =>
    out.push({ id: `width-${slugifyId(w.label)}`, group: "widths", label: w.label, add: w.add, hex: "", active: true, sortOrder: i + 1 }),
  );
  ATTACHMENTS.forEach((a, i) =>
    out.push({ id: `attachment-${slugifyId(a.label)}`, group: "attachments", label: a.label, add: a.add, hex: "", active: true, sortOrder: i + 1 }),
  );
  BAND_COLOURS.forEach((c, i) =>
    out.push({ id: `band-${slugifyId(c.name)}`, group: "bandColours", label: c.name, add: 0, hex: c.hex, active: true, sortOrder: i + 1 }),
  );
  IMPRINT_COLOURS.forEach((name, i) =>
    out.push({ id: `imprint-${slugifyId(name)}`, group: "imprintColours", label: name, add: 0, hex: "", active: true, sortOrder: i + 1 }),
  );
  return out;
}

export function blankConfigOption(group: OptionGroupKey): ConfigOption {
  const isColour = group === "bandColours";
  return {
    id: `opt-${Date.now().toString(36)}`,
    group,
    label: "",
    add: 0,
    hex: isColour ? "#2563eb" : "",
    active: true,
    sortOrder: 99,
  };
}

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
}

/** All configurator options. Server render = seed (no localStorage). */
export function loadConfigOptions(): ConfigOption[] {
  if (typeof window === "undefined") return seedConfigOptions();
  const stored = readJson<ConfigOption[]>(OPTIONS_KEY);
  if (stored && Array.isArray(stored) && stored.length > 0) return stored;
  const seeded = seedConfigOptions();
  writeJson(OPTIONS_KEY, seeded);
  return seeded;
}

export function saveConfigOptions(options: ConfigOption[]) {
  writeJson(OPTIONS_KEY, options);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OPTIONS_CHANGED_EVENT));
  }
}

export function resetConfigOptions(): ConfigOption[] {
  const seeded = seedConfigOptions();
  saveConfigOptions(seeded);
  return seeded;
}

export function optionsForGroup(all: ConfigOption[], group: OptionGroupKey): ConfigOption[] {
  return all
    .filter((o) => o.group === group)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
}

export function activeOptionsForGroup(all: ConfigOption[], group: OptionGroupKey): ConfigOption[] {
  return optionsForGroup(all, group).filter((o) => o.active);
}

export function validateConfigOptions(options: ConfigOption[]): string[] {
  const errors: string[] = [];
  const isColourGroup = (g: OptionGroupKey) => g === "bandColours" || g === "imprintColours";
  for (const g of OPTION_GROUPS) {
    const group = optionsForGroup(options, g.key);
    if (group.filter((o) => o.active).length === 0) {
      errors.push(`${g.label}: at least one option must stay active, or buyers cannot configure a product.`);
    }
    const seen = new Set<string>();
    for (const o of group) {
      if (!o.label.trim()) errors.push(`${g.label}: every option needs a label.`);
      const key = o.label.trim().toLowerCase();
      if (key && seen.has(key)) errors.push(`${g.label}: duplicate label "${o.label}".`);
      seen.add(key);
      if (!(o.add >= 0)) errors.push(`"${o.label || "Unnamed"}" — the price add-on cannot be negative.`);
      if (g.key === "bandColours" && o.hex && !/^#[0-9a-fA-F]{6}$/.test(o.hex)) {
        errors.push(`"${o.label || "Unnamed"}" — colour must be a hex code like #1e3a5f.`);
      }
      if (isColourGroup(g.key) && o.group === "bandColours" && !o.hex) {
        errors.push(`"${o.label || "Unnamed"}" — band colours need a hex colour.`);
      }
    }
  }
  return errors;
}
