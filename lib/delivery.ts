// BrandForge Promo — delivery options (v5).
// Admin-configurable in /admin/delivery, stored in this browser
// (localStorage) until Medusa moves settings to the server.
// A delivery date is ALWAYS computed from today: delivery date =
// today + option.days (calendar days). Customers never pick a past
// date — they pick a speed, and the date follows from today.

import { formatShortDate } from "./data";

export type DeliveryOption = {
  id: string;
  /** e.g. "Standard", "Express", "Rush" */
  label: string;
  /** Days from the order date until delivery, e.g. 3, 5, 7, 10. */
  days: number;
  /** Extra charge in USD on top of the order (0 = free). */
  extraCharge: number;
  active: boolean;
  isDefault: boolean;
};

export const DELIVERY_OPTIONS_KEY = "brandforge_delivery_options_v1";

export const DEFAULT_DELIVERY_OPTIONS: DeliveryOption[] = [
  { id: "standard-10", label: "Standard", days: 10, extraCharge: 0, active: true, isDefault: true },
  { id: "standard-7", label: "Standard", days: 7, extraCharge: 0, active: true, isDefault: false },
  { id: "express-5", label: "Express", days: 5, extraCharge: 14.99, active: true, isDefault: false },
  { id: "rush-3", label: "Rush", days: 3, extraCharge: 29.99, active: true, isDefault: false },
];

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

/** All delivery options. Server render = defaults (no localStorage). */
export function loadDeliveryOptions(): DeliveryOption[] {
  if (typeof window === "undefined") return DEFAULT_DELIVERY_OPTIONS;
  const stored = readJson<DeliveryOption[]>(DELIVERY_OPTIONS_KEY);
  if (stored && Array.isArray(stored) && stored.length > 0) return stored;
  writeJson(DELIVERY_OPTIONS_KEY, DEFAULT_DELIVERY_OPTIONS);
  return DEFAULT_DELIVERY_OPTIONS;
}

export function saveDeliveryOptions(options: DeliveryOption[]) {
  writeJson(DELIVERY_OPTIONS_KEY, options);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("brandforge-delivery-changed"));
  }
}

export function resetDeliveryOptions(): DeliveryOption[] {
  saveDeliveryOptions(DEFAULT_DELIVERY_OPTIONS);
  return DEFAULT_DELIVERY_OPTIONS;
}

export function activeDeliveryOptions(all?: DeliveryOption[]): DeliveryOption[] {
  const options = all ?? loadDeliveryOptions();
  return options.filter((o) => o.active).sort((a, b) => a.days - b.days);
}

export function defaultDeliveryOption(all?: DeliveryOption[]): DeliveryOption {
  const options = all ?? loadDeliveryOptions();
  return (
    options.find((o) => o.isDefault && o.active) ??
    activeDeliveryOptions(options)[0] ??
    DEFAULT_DELIVERY_OPTIONS[0]
  );
}

export function getDeliveryOption(id: string, all?: DeliveryOption[]): DeliveryOption | undefined {
  const options = all ?? loadDeliveryOptions();
  return options.find((o) => o.id === id);
}

/** Delivery date for an option, counted from `from` (default: today). */
export function deliveryDateFor(option: DeliveryOption, from: Date = new Date()): Date {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  d.setDate(d.getDate() + option.days);
  return d;
}

export function formatDeliveryDate(option: DeliveryOption, from?: Date): string {
  return formatShortDate(deliveryDateFor(option, from));
}

/** "Arrives Fri, Dec 4" — the line buyers see on product/cart/checkout. */
export function deliveryLabel(option: DeliveryOption, from?: Date): string {
  return `Arrives ${formatDeliveryDate(option, from)}`;
}

export function validateDeliveryOptions(options: DeliveryOption[]): string[] {
  const errors: string[] = [];
  if (options.length === 0) errors.push("Add at least one delivery option.");
  if (options.filter((o) => o.isDefault).length !== 1)
    errors.push("Exactly one option must be the default.");
  if (options.filter((o) => o.active).length === 0)
    errors.push("At least one option must be active.");
  const seen = new Set<string>();
  for (const o of options) {
    if (!o.label.trim()) errors.push("Every option needs a name (e.g. Standard, Express, Rush).");
    if (!(o.days >= 1) || !Number.isInteger(o.days))
      errors.push(`"${o.label || "Unnamed"}" — days must be a whole number of at least 1.`);
    if (!(o.extraCharge >= 0))
      errors.push(`"${o.label || "Unnamed"}" — extra charge cannot be negative.`);
    const key = `${o.label.trim().toLowerCase()}::${o.days}`;
    if (seen.has(key)) errors.push(`Duplicate option: "${o.label}" at ${o.days} days.`);
    seen.add(key);
  }
  return errors;
}

/** Server-side guard for a delivery option sent by the checkout client. */
export function isPlausibleDeliveryOption(value: unknown): value is {
  label: string;
  days: number;
  extraCharge: number;
} {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.label === "string" &&
    v.label.trim().length > 0 &&
    v.label.trim().length <= 80 &&
    typeof v.days === "number" &&
    Number.isInteger(v.days) &&
    v.days >= 1 &&
    v.days <= 30 &&
    typeof v.extraCharge === "number" &&
    v.extraCharge >= 0 &&
    v.extraCharge <= 500
  );
}
