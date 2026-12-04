"use client";

import { useEffect, useState } from "react";
import {
  activeDeliveryOptions,
  defaultDeliveryOption,
  deliveryDateFor,
  deliveryLabel,
  formatDeliveryDate,
  loadDeliveryOptions,
  type DeliveryOption,
} from "@/lib/delivery";
import { formatShortDate, money } from "@/lib/data";
import { fetchMongoDeliveryOptions, mergeMongoDeliveryOptions } from "@/lib/storeApi";

/** Delivery options from the admin store (this browser). Server render = defaults.
 * v8.5: after mount, also fetches GET /api/delivery-options (MongoDB-first)
 * and merges it in — MongoDB wins when this browser still holds the
 * untouched defaults; an admin edit made in this browser wins. */
export function useDeliveryOptions(): DeliveryOption[] {
  const [options, setOptions] = useState<DeliveryOption[]>(() => loadDeliveryOptions());
  const [, setTick] = useState(0);
  useEffect(() => {
    const refresh = () => setTick((t) => t + 1);
    window.addEventListener("storage", refresh);
    window.addEventListener("brandforge-delivery-changed", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("brandforge-delivery-changed", refresh);
    };
  }, []);
  useEffect(() => {
    let cancelled = false;
    void fetchMongoDeliveryOptions().then((mongo) => {
      if (cancelled || !mongo) return;
      setOptions((current) => mergeMongoDeliveryOptions(current, mongo));
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return options;
}

/**
 * Delivery-speed selector (v5). The buyer picks a speed; the date is
 * always computed from today (today + days) — never a past date.
 * `eventDate` (optional) warns when the chosen delivery date is after
 * the buyer's event date.
 */
export function DeliveryOptionPicker({
  value,
  onChange,
  today,
  eventDate,
}: {
  value: DeliveryOption;
  onChange: (option: DeliveryOption) => void;
  today: Date | null;
  eventDate?: Date | null;
}) {
  const all = useDeliveryOptions();
  const options = activeDeliveryOptions(all);
  const current = options.find((o) => o.id === value.id) ?? defaultDeliveryOption(all);

  return (
    <div className="space-y-2">
      {options.map((o) => {
        const arrives = today ? deliveryDateFor(o, today) : null;
        const lateForEvent = eventDate && arrives ? arrives > new Date(eventDate.toDateString()) : false;
        const selected = o.id === current.id;
        return (
          <label
            key={o.id}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${
              selected ? "border-navy bg-slate-50" : "border-slate-200"
            }`}
          >
            <input
              type="radio"
              name="delivery-option"
              checked={selected}
              onChange={() => onChange(o)}
              className="mt-1 cursor-pointer"
            />
            <span className="flex-1">
              <span className="flex flex-wrap items-baseline justify-between gap-2">
                <strong>
                  {o.label} — delivery in {o.days} day{o.days > 1 ? "s" : ""}
                </strong>
                <span className="font-bold text-navy">
                  {o.extraCharge === 0 ? "Free" : `+${money(o.extraCharge)}`}
                </span>
              </span>
              <span className="block text-sm text-slate-600">
                {arrives ? deliveryLabel(o, today ?? undefined) : `Arrives in ${o.days} days`} ·{" "}
                {o.isDefault ? "Default speed. " : ""}
                {o.extraCharge === 0
                  ? "No extra charge."
                  : "Extra charge for faster delivery — shown in your total."}
              </span>
              {lateForEvent && arrives && (
                <span className="mt-1 block rounded bg-amber-50 p-2 text-sm text-amber-900">
                  ⚠ This arrives {formatShortDate(arrives)}, after your event on{" "}
                  {eventDate ? formatShortDate(eventDate) : ""}. Pick a faster
                  option above, or request rush in a quote.
                </span>
              )}
            </span>
          </label>
        );
      })}
      <p className="text-xs text-slate-500">
        Delivery dates are always counted from today — e.g. Rush (3 days)
        ordered today arrives {today ? formatDeliveryDate(options.find((o) => o.days === 3) ?? current, today) : "in 3 days"}.
        The extra charge, if any, is added to your all-in total below.
      </p>
    </div>
  );
}
