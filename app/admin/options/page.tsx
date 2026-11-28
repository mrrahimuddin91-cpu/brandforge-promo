"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  blankConfigOption,
  loadConfigOptions,
  OPTION_GROUPS,
  resetConfigOptions,
  saveConfigOptions,
  validateConfigOptions,
  type ConfigOption,
  type OptionGroupKey,
} from "@/lib/options";
import {
  loadManagedProducts,
  saveManagedProducts,
  type ManagedProduct,
} from "@/lib/admin";
import { money } from "@/lib/data";

/**
 * Admin → Options (v6). Every configurator choice — lengths, widths,
 * attachments, band colours, imprint colours — is managed here:
 * add / edit / delete / enable-disable / sort order / price add-on.
 * The configurator reads this store, so changes show on the storefront
 * in the same browser immediately after Save. Saved in this browser
 * (localStorage) until Medusa.
 */
export default function AdminOptions() {
  const [options, setOptions] = useState<ConfigOption[]>(() => loadConfigOptions());
  const [group, setGroup] = useState<OptionGroupKey>("lengths");
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [autoSaved, setAutoSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  // v6.1 — BUG FIX: options used to be saved only when the admin clicked
  // "Save options". Adding an option and then navigating to Admin →
  // Products (without scrolling down to Save) silently discarded it, so
  // it never appeared in the product edit form. Options now AUTO-SAVE on
  // every change (debounced, only when valid) — there is no separate
  // save step to miss. The manual Save button is kept as a confirmation.
  // Previous options, keyed by ID (not label): renaming an option used
  // to drop it from products (pruning matched by label). Matching by ID
  // renames it in products too.
  const prevOptionsRef = useRef<Map<string, string>>(
    new Map(loadConfigOptions().map((o) => [o.id, o.label])),
  );
  const firstRenderRef = useRef(true);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const groupMeta = OPTION_GROUPS.find((g) => g.key === group)!;
  const isColourGroup = group === "bandColours" || group === "imprintColours";
  const list = options
    .filter((o) => o.group === group)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));

  function update(id: string, patch: Partial<ConfigOption>) {
    setOptions((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
    setSaved(false);
  }

  function move(id: string, dir: -1 | 1) {
    setOptions((prev) => {
      const next = [...prev];
      const idx = next.findIndex((o) => o.id === id);
      const swap = next.findIndex(
        (o) => o.group === group && o.sortOrder === next[idx].sortOrder + dir,
      );
      if (idx < 0 || swap < 0) return prev;
      const tmp = next[idx].sortOrder;
      next[idx] = { ...next[idx], sortOrder: next[swap].sortOrder };
      next[swap] = { ...next[swap], sortOrder: tmp };
      return next;
    });
    setSaved(false);
  }

  function addOption() {
    const maxOrder = Math.max(0, ...list.map((o) => o.sortOrder));
    setOptions((prev) => [
      ...prev,
      { ...blankConfigOption(group), sortOrder: maxOrder + 1 },
    ]);
    setSaved(false);
  }

  function remove(id: string) {
    setOptions((prev) => prev.filter((o) => o.id !== id));
    setConfirmDelete(null);
    setSaved(false);
  }

  /** Keep products in step with the options store (v6.1, ID-based):
   * - Renamed option (same ID, new label): rename it in every product
   *   that had it selected, instead of dropping it.
   * - Deleted option: remove it from products that had it selected.
   * - Edited price add-on / hex: products store labels only, so the
   *   new price/colour flows through automatically (configurator reads
   *   the live store by label).
   * - NEW option: deliberately NOT auto-ticked on products. It appears
   *   in the product edit form (unticked) so the admin can tick it for
   *   the products it applies to — auto-ticking it everywhere was
   *   surprising, and the old label-based prune could not tell a new
   *   option from a renamed one. A product is never left with zero
   *   choices in a group: if pruning empties a group, all active
   *   options in that group are restored for that product. */
  function pruneProductsAfterSave(next: ConfigOption[]) {
    const products = loadManagedProducts();
    let changed = false;
    const activeLabels = (g: OptionGroupKey) =>
      next.filter((o) => o.group === g && o.active).map((o) => o.label);
    const byId = new Map(next.map((o) => [o.id, o]));
    const prevMap = prevOptionsRef.current;
    const prune = (p: ManagedProduct): ManagedProduct => {
      const keep = (field: "lengths" | "widths" | "attachments" | "colours", g: OptionGroupKey) => {
        const renamed = p[field].map((label) => {
          // Find the option whose label used to be this one (same ID).
          for (const [id, oldLabel] of prevMap) {
            const opt = byId.get(id);
            if (opt && opt.group === g && oldLabel === label) return opt.label;
          }
          return label;
        });
        const kept = renamed.filter((label) =>
          next.some((o) => o.group === g && o.label === label),
        );
        return kept.length > 0 ? kept : activeLabels(g);
      };
      const nextP: ManagedProduct = {
        ...p,
        lengths: keep("lengths", "lengths"),
        widths: keep("widths", "widths"),
        attachments: keep("attachments", "attachments"),
        colours: keep("colours", "bandColours"),
      };
      if (JSON.stringify(nextP) !== JSON.stringify(p)) changed = true;
      return nextP;
    };
    const pruned = products.map(prune);
    if (changed) {
      saveManagedProducts(pruned);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("brandforge-products-changed"));
      }
    }
    prevOptionsRef.current = new Map(next.map((o) => [o.id, o.label]));
  }

  /** Persist one set of options + keep products in step. */
  function persist(next: ConfigOption[]) {
    saveConfigOptions(next);
    pruneProductsAfterSave(next);
  }

  // v6.1 auto-save: every change is written to localStorage (debounced,
  // only when the options are valid — e.g. not while a new option's
  // label is still empty). Without this, adding an option and leaving
  // the page without clicking Save discarded it entirely.
  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      if (validateConfigOptions(options).length > 0) return;
      persist(options);
      setAutoSaved(true);
      setSaved(false);
    }, 500);
    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options]);

  function save() {
    const errs = validateConfigOptions(options);
    setErrors(errs);
    if (errs.length > 0) return;
    persist(options);
    setSaved(true);
    setAutoSaved(false);
  }

  function reset() {
    if (
      !window.confirm(
        "Reset all configurator options to the defaults (lengths 30/36/42/48 in, widths 5/8\" / 3/4\" / 1\", the 8 attachments, 10 band colours, 7 imprint colours)?",
      )
    )
      return;
    const next = resetConfigOptions();
    // Reset restores the seed, so treat every seeded label as known —
    // products keep their selections where the label still exists.
    prevOptionsRef.current = new Map(next.map((o) => [o.id, o.label]));
    setOptions(next);
    pruneProductsAfterSave(next);
    setErrors([]);
    setSaved(true);
  }

  return (
    <div>
      <h1 className="text-2xl font-black text-navy">Configurator options</h1>
      <p className="mt-1 max-w-3xl text-slate-600">
        Everything a buyer picks in Step 1 (and Step 4, imprint colour) of the
        configurator lives here. Add a new length, width, attachment or colour,
        change its price add-on, or delete one — changes save automatically,
        so you can leave this page straight away. A new option then appears
        in the product edit form (unticked) — tick it there to offer it on
        that product, in{" "}
        <Link href="/admin/products" className="font-bold text-forge underline">
          Admin → Products
        </Link>
        .
      </p>
      <p className="mt-2 max-w-3xl rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
        Saved in this browser only (localStorage) — like products and orders,
        options become server-wide with the Medusa backend.
      </p>

      {/* Group tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {OPTION_GROUPS.map((g) => (
          <button
            key={g.key}
            type="button"
            onClick={() => {
              setGroup(g.key);
              setConfirmDelete(null);
            }}
            className={`rounded-full border px-4 py-2 text-sm font-bold ${
              group === g.key ? "border-navy bg-navy text-white" : "border-slate-300 bg-white text-navy hover:border-navy"
            }`}
          >
            {g.label} ({options.filter((o) => o.group === g.key).length})
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm text-slate-600">{groupMeta.hint}</p>

      {errors.length > 0 && (
        <div className="mt-4 max-w-3xl rounded-lg bg-red-50 p-4 text-sm font-semibold text-red-700">
          {errors.map((e) => (
            <p key={e}>• {e}</p>
          ))}
        </div>
      )}

      <div className="mt-4 max-w-3xl space-y-3">
        {list.map((o, i) => (
          <div key={o.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_110px_110px_auto]">
              <label className="block text-sm font-bold text-navy">
                Label *
                <input
                  value={o.label}
                  onChange={(e) => update(o.id, { label: e.target.value })}
                  placeholder={group === "lengths" ? "e.g. 36 in" : group === "bandColours" ? "e.g. Navy" : "e.g. Carabiner"}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
                />
              </label>
              <label className="block text-sm font-bold text-navy">
                Price add-on ($)
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={o.add}
                  onChange={(e) => update(o.id, { add: Math.max(0, Number(e.target.value) || 0) })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
                />
              </label>
              {group === "bandColours" ? (
                <label className="block text-sm font-bold text-navy">
                  Colour *
                  <span className="mt-1 flex items-center gap-2">
                    <input
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(o.hex) ? o.hex : "#2563eb"}
                      onChange={(e) => update(o.id, { hex: e.target.value })}
                      className="h-10 w-12 rounded border border-slate-300"
                    />
                    <input
                      value={o.hex}
                      onChange={(e) => update(o.id, { hex: e.target.value })}
                      placeholder="#1e3a5f"
                      className="w-24 rounded-lg border border-slate-300 px-2 py-2 font-normal"
                    />
                  </span>
                </label>
              ) : (
                <span className="text-sm text-slate-500 self-end pb-2">
                  {o.add > 0 ? `Buyer sees +${money(o.add)}` : "No extra charge"}
                </span>
              )}
              <div className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={() => move(o.id, -1)}
                  disabled={i === 0}
                  aria-label="Move up"
                  className="rounded-lg border border-slate-300 px-2 py-2 text-sm font-bold disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => move(o.id, 1)}
                  disabled={i === list.length - 1}
                  aria-label="Move down"
                  className="rounded-lg border border-slate-300 px-2 py-2 text-sm font-bold disabled:opacity-30"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => update(o.id, { active: !o.active })}
                  className={`rounded-lg border px-3 py-2 text-sm font-bold ${o.active ? "border-green-600 text-green-700" : "border-slate-300 text-slate-500"}`}
                >
                  {o.active ? "Active" : "Disabled"}
                </button>
              </div>
            </div>
            {isColourGroup && group === "imprintColours" && (
              <p className="mt-2 text-sm text-slate-600">
                Imprint colours are shown as text buttons in Step 4 — no swatch is needed.
              </p>
            )}
            {group === "bandColours" && (
              <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                <span className="inline-block h-5 w-5 rounded-full border border-slate-300" style={{ backgroundColor: o.hex }} />
                Swatch preview · {o.active ? "Shown to buyers." : "Hidden from buyers."}
              </p>
            )}
            {confirmDelete === o.id ? (
              <p className="mt-2 text-sm">
                Delete “{o.label || "this option"}”? It will also be removed from any product that had it selected.{" "}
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
          + Add {groupMeta.label.slice(0, -1) === "Band colour" ? "band colour" : groupMeta.label.toLowerCase().replace(/s$/, "")}
        </button>
        <button type="button" onClick={save} className="rounded-lg bg-forge px-6 py-3 font-bold text-white hover:bg-orange-600">
          Save options
        </button>
        <button type="button" onClick={reset} className="rounded-lg border border-slate-300 px-5 py-3 font-bold text-navy hover:border-navy">
          Reset to defaults
        </button>
        {saved && <span className="text-sm font-bold text-green-700">Saved in this browser.</span>}
        {!saved && autoSaved && <span className="text-sm font-bold text-green-700">✓ Saved automatically in this browser.</span>}
        {!saved && !autoSaved && (
          <span className="text-sm text-slate-600">Changes save automatically — the Save button is just a confirmation.</span>
        )}
      </div>

      <h2 className="mt-8 text-lg font-black text-navy">How it works</h2>
      <ul className="mt-3 max-w-3xl list-disc space-y-2 rounded-xl border border-slate-200 bg-white p-5 pl-9 text-sm text-slate-700">
        <li>Lengths, widths and attachments show their price add-on in the configurator, e.g. 3/4&quot; (+$0.05) — the add-on is charged per unit, on top of the tier price.</li>
        <li>
          <strong>How to add an option to a product:</strong> add it here, then
          open that product in Admin → Products → Edit — the new option
          appears in “Configurator options for this product”, unticked. Tick
          it and save the product, and buyers can pick it in the
          configurator. A product with no selection saved yet offers every
          active option.
        </li>
        <li>Renaming an option renames it on products that had it selected; editing its price add-on or colour updates it everywhere at once.</li>
        <li>Disabling an option hides it from buyers but keeps it for later; deleting it removes it from products too (a product is never left with zero choices in a group).</li>
        <li>Use the ↑ ↓ buttons to change the order buyers see the options in.</li>
      </ul>
    </div>
  );
}
