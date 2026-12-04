"use client";

import { useEffect, useState } from "react";
import {
  loadDeliveryOptions,
  resetDeliveryOptions,
  saveDeliveryOptions,
  validateDeliveryOptions,
  type DeliveryOption,
} from "@/lib/delivery";
import {
  fetchMongoDeliveryOptions,
  mergeMongoDeliveryOptions,
  saveDeliveryOptionsToApi,
} from "@/lib/storeApi";
import { money } from "@/lib/data";
import { AdminPageHeader } from "@/components/admin/AdminUI";

/**
 * Admin → Delivery (v5). The store owner sets delivery speeds here:
 * name, days from today, extra charge. The storefront always computes
 * the delivery date from today + days, so dates are always in the future.
 * Saved in this browser (localStorage) until Medusa.
 */
export default function AdminDelivery() {
  const [options, setOptions] = useState<DeliveryOption[]>(() => loadDeliveryOptions());
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  // v8.5: delivery options also live in MongoDB — fetch them after mount
  // and merge (MongoDB wins when this browser still holds the untouched
  // defaults). The storefront picker reads the same API.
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

  function update(id: string, patch: Partial<DeliveryOption>) {
    setOptions((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
    setSaved(false);
  }

  function setDefault(id: string) {
    setOptions((prev) => prev.map((o) => ({ ...o, isDefault: o.id === id })));
    setSaved(false);
  }

  function addOption() {
    const id = `opt-${Date.now().toString(36)}`;
    setOptions((prev) => [
      ...prev,
      { id, label: "Express", days: 5, extraCharge: 9.99, active: true, isDefault: false },
    ]);
    setSaved(false);
  }

  function remove(id: string) {
    const target = options.find((o) => o.id === id);
    if (target?.isDefault) {
      setErrors(["Make another option the default before deleting the default one."]);
      setConfirmDelete(null);
      return;
    }
    setOptions((prev) => prev.filter((o) => o.id !== id));
    setConfirmDelete(null);
    setSaved(false);
  }

  function save() {
    const errs = validateDeliveryOptions(options);
    setErrors(errs);
    if (errs.length > 0) return;
    saveDeliveryOptions(options);
    void saveDeliveryOptionsToApi(options);
    setSaved(true);
  }

  function reset() {
    if (!window.confirm("Reset delivery options to the defaults (Standard 10 days free, Standard 7 days free, Express 5 days +$14.99, Rush 3 days +$29.99)?")) return;
    const next = resetDeliveryOptions();
    setOptions(next);
    setErrors([]);
    setSaved(true);
  }

  return (
    <div>
      <AdminPageHeader
        title="Delivery options"
        subtitle="Set the delivery speeds buyers can pick. The delivery date is always counted from today — e.g. Rush (3 days) ordered today arrives in 3 days. The extra charge is added once per order, on top of the product total and shipping, and is shown to the buyer before they add to cart. Saved in the store database, so every device and buyer sees the same options — this browser keeps a copy as fallback."
      />

      {errors.length > 0 && (
        <div className="mt-4 max-w-3xl rounded-lg bg-red-50 p-4 text-sm font-semibold text-red-700">
          {errors.map((e) => (
            <p key={e}>{e}</p>
          ))}
        </div>
      )}

      <div className="mt-6 max-w-3xl space-y-3">
        {options.map((o) => (
          <div key={o.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="grid gap-3 sm:grid-cols-4">
              <label className="block text-sm font-bold text-navy">
                Name
                <input
                  value={o.label}
                  onChange={(e) => update(o.id, { label: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
                  placeholder="Standard / Express / Rush"
                />
              </label>
              <label className="block text-sm font-bold text-navy">
                Days from today
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={o.days}
                  onChange={(e) => update(o.id, { days: Math.max(1, Math.floor(Number(e.target.value) || 1)) })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
                />
              </label>
              <label className="block text-sm font-bold text-navy">
                Extra charge ($)
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={o.extraCharge}
                  onChange={(e) => update(o.id, { extraCharge: Math.max(0, Number(e.target.value) || 0) })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
                />
              </label>
              <div className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={() => update(o.id, { active: !o.active })}
                  className={`rounded-lg border px-3 py-2 text-sm font-bold ${o.active ? "border-green-600 text-green-700" : "border-slate-300 text-slate-500"}`}
                >
                  {o.active ? "Active" : "Disabled"}
                </button>
                <button
                  type="button"
                  onClick={() => setDefault(o.id)}
                  disabled={o.isDefault}
                  className={`rounded-lg border px-3 py-2 text-sm font-bold ${o.isDefault ? "border-navy bg-navy text-white" : "border-slate-300 text-navy hover:border-navy"}`}
                >
                  {o.isDefault ? "★ Default" : "Set default"}
                </button>
              </div>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Buyer sees: <strong>{o.label} — delivery in {o.days} day{o.days > 1 ? "s" : ""}</strong> ·{" "}
              {o.extraCharge === 0 ? "Free" : `+${money(o.extraCharge)}`} ·{" "}
              {o.isDefault ? "This is the default speed. " : ""}
              {o.active ? "Shown to buyers." : "Hidden from buyers."}
            </p>
            {confirmDelete === o.id ? (
              <p className="mt-2 text-sm">
                Delete this option?{" "}
                <button type="button" onClick={() => remove(o.id)} className="font-bold text-red-600 underline">Yes, delete</button>{" "}
                <button type="button" onClick={() => setConfirmDelete(null)} className="font-bold text-navy underline">Cancel</button>
              </p>
            ) : (
              <button type="button" onClick={() => setConfirmDelete(o.id)} className="mt-2 text-sm font-bold text-red-600 underline">
                Delete option
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" onClick={addOption} className="rounded-lg border border-navy px-5 py-3 font-bold text-navy hover:bg-slate-50">
          + Add delivery option
        </button>
        <button type="button" onClick={save} className="rounded-lg bg-forge px-6 py-3 font-bold text-white hover:bg-orange-600">
          Save delivery options
        </button>
        <button type="button" onClick={reset} className="rounded-lg border border-slate-300 px-5 py-3 font-bold text-navy hover:border-navy">
          Reset to defaults
        </button>
        {saved && <span className="text-sm font-bold text-green-700">Saved in this browser.</span>}
      </div>

      <h2 className="mt-8 text-lg font-black text-navy">How the date works</h2>
      <ul className="mt-3 max-w-3xl list-disc space-y-2 rounded-xl border border-slate-200 bg-white p-5 pl-9 text-sm text-slate-700">
        <li>Every option is “delivery after X days from today”. A buyer can never pick a past date.</li>
        <li>Changing the days here changes the date every buyer sees, immediately, on product pages, in the configurator, cart and checkout.</li>
        <li>The extra charge is added once per order (not per item) — the fastest delivery the buyer picked governs the order.</li>
        <li>Orders already placed keep the delivery option they were ordered with; you can change it on the order in Admin → Orders.</li>
      </ul>
    </div>
  );
}
