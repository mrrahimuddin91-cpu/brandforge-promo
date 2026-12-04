"use client";

import { useEffect, useRef, useState } from "react";
import {
  blankConfigOption,
  loadConfigOptions,
  OPTION_GROUPS,
  resetConfigOptions,
  saveConfigOptions,
  seedConfigOptions,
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
import { AdminCard, AdminCardHeader, AdminPageHeader } from "@/components/admin/AdminUI";
import {
  fetchMongoConfigOptions,
  mergeMongoConfigOptions,
  saveConfigOptionsToApi,
} from "@/lib/storeApi";

/**
 * Admin → Options (v7.3). Every configurator choice — lengths, widths,
 * attachments, band colours, imprint colours — is managed here.
 *
 * Layout: a left panel with a group dropdown (plus a clickable group
 * list) and a proper table for the selected group, with search, Add
 * and Reset in a toolbar above the table. The data model, the
 * localStorage store and the auto-save behaviour are unchanged from
 * v6/v6.1 — the configurator reads this store, so changes show on the
 * storefront in the same browser immediately. Saved in this browser
 * (localStorage) until Medusa.
 */
const SINGULAR: Record<OptionGroupKey, string> = {
  lengths: "length",
  widths: "width",
  attachments: "attachment",
  bandColours: "band colour",
  imprintColours: "imprint colour",
};

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export default function AdminOptions() {
  const [options, setOptions] = useState<ConfigOption[]>(() => loadConfigOptions());
  const [group, setGroup] = useState<OptionGroupKey>("lengths");
  const [search, setSearch] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [saveState, setSaveState] = useState<"idle" | "pending" | "saved" | "blocked">("idle");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [newId, setNewId] = useState<string | null>(null);
  // v6.1 — BUG FIX: options used to be saved only when the admin clicked
  // "Save options". Adding an option and then navigating to Admin →
  // Products (without scrolling down to Save) silently discarded it, so
  // it never appeared in the product edit form. Options now AUTO-SAVE on
  // every change (debounced, only when valid) — there is no separate
  // save step to miss. Previous options, keyed by ID (not label): renaming
  // an option used to drop it from products (pruning matched by label).
  // Matching by ID renames it in products too.
  const prevOptionsRef = useRef<Map<string, string>>(
    new Map(loadConfigOptions().map((o) => [o.id, o.label])),
  );
  const firstRenderRef = useRef(true);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const groupMeta = OPTION_GROUPS.find((g) => g.key === group)!;
  const isColourGroup = group === "bandColours" || group === "imprintColours";
  const fullList = options
    .filter((o) => o.group === group)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
  const query = search.trim().toLowerCase();
  const list = query
    ? fullList.filter(
        (o) => o.label.toLowerCase().includes(query) || (o.hex && o.hex.toLowerCase().includes(query)),
      )
    : fullList;
  const countFor = (g: OptionGroupKey) => options.filter((o) => o.group === g).length;

  function switchGroup(g: OptionGroupKey) {
    setGroup(g);
    setSearch("");
    setConfirmDelete(null);
    setErrors([]);
  }

  function update(id: string, patch: Partial<ConfigOption>) {
    setOptions((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
    setSaveState("pending");
    setErrors([]);
  }

  /** Refuse to leave a group with no active option — buyers could not
   * configure a product. Returns true when the change is blocked. */
  function wouldLeaveNoneActive(id: string): boolean {
    const target = options.find((o) => o.id === id);
    if (!target || !target.active) return false;
    return fullList.filter((o) => o.active && o.id !== id).length === 0;
  }

  function toggleActive(id: string) {
    const target = options.find((o) => o.id === id);
    if (!target) return;
    if (target.active && wouldLeaveNoneActive(id)) {
      setErrors([
        `${groupMeta.label}: at least one option must stay active, or buyers cannot configure a product.`,
      ]);
      return;
    }
    update(id, { active: !target.active });
  }

  function move(id: string, dir: -1 | 1) {
    const idx = fullList.findIndex((o) => o.id === id);
    if (idx < 0) return;
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= fullList.length) return;
    setOptions((prev) => {
      const next = [...prev];
      const a = next.findIndex((o) => o.id === fullList[idx].id);
      const b = next.findIndex((o) => o.id === fullList[swapIdx].id);
      if (a < 0 || b < 0) return prev;
      const tmp = next[a].sortOrder;
      next[a] = { ...next[a], sortOrder: next[b].sortOrder };
      next[b] = { ...next[b], sortOrder: tmp };
      return next;
    });
    setSaveState("pending");
    setErrors([]);
  }

  function addOption() {
    const maxOrder = Math.max(0, ...fullList.map((o) => o.sortOrder));
    const blank = { ...blankConfigOption(group), sortOrder: maxOrder + 1 };
    setOptions((prev) => [...prev, blank]);
    setSearch("");
    setNewId(blank.id);
    setSaveState("pending");
    setErrors([]);
  }

  function remove(id: string) {
    const target = options.find((o) => o.id === id);
    if (target?.active && wouldLeaveNoneActive(id)) {
      setErrors([
        `${groupMeta.label}: cannot delete “${target.label || "this option"}” — it is the last active option. Activate another option first.`,
      ]);
      setConfirmDelete(null);
      return;
    }
    setOptions((prev) => prev.filter((o) => o.id !== id));
    setConfirmDelete(null);
    setSaveState("pending");
    setErrors([]);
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

  /** Persist one set of options + keep products in step. v8.5: also
   * writes to MongoDB, so the configurator on every device sees them. */
  function persist(next: ConfigOption[]) {
    saveConfigOptions(next);
    void saveConfigOptionsToApi(next);
    pruneProductsAfterSave(next);
  }

  // v8.5: options also live in MongoDB — fetch them after mount and
  // merge (MongoDB wins when this browser still holds the untouched
  // seeded options; an edit made in this browser wins). The merge
  // triggers the debounced auto-save below, which writes the merged
  // list back to both stores.
  useEffect(() => {
    let cancelled = false;
    void fetchMongoConfigOptions().then((mongo) => {
      if (cancelled || !mongo) return;
      setOptions((current) => mergeMongoConfigOptions(current, mongo));
    });
    return () => {
      cancelled = true;
    };
  }, []);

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
      const errs = validateConfigOptions(options);
      if (errs.length > 0) {
        setSaveState("blocked");
        return;
      }
      persist(options);
      setSaveState("saved");
    }, 500);
    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options]);

  /** Reset only the currently selected group to its seeded defaults. */
  function resetGroup() {
    if (
      !window.confirm(
        `Reset ${groupMeta.label} to the defaults (${groupMeta.hint})? Other groups are not affected.`,
      )
    )
      return;
    const seeded = seedConfigOptions().filter((o) => o.group === group);
    const next = [...options.filter((o) => o.group !== group), ...seeded];
    persist(next);
    setOptions(next);
    setErrors([]);
    setSaveState("saved");
    setConfirmDelete(null);
  }

  /** Reset every group to the seeded defaults. */
  function resetAll() {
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
    setSaveState("saved");
    setConfirmDelete(null);
  }

  return (
    <div>
      <AdminPageHeader
        title="Configurator options"
        subtitle="Everything a buyer picks in Step 1 (and Step 4, imprint colour) of the configurator lives here. Add a new length, width, attachment or colour, change its price add-on, or delete one — changes save automatically, so you can leave this page straight away. A new option then appears in the product edit form (unticked) — tick it there to offer it on that product. Saved in the store database, so every device sees the same options — this browser keeps a copy as fallback."
      />

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[280px_1fr]">
        {/* ---- Left panel: group dropdown + group list ---- */}
        <AdminCard className="lg:sticky lg:top-4">
          <div className="border-b border-slate-100 px-5 py-4">
            <label htmlFor="option-group-select" className="block text-sm font-bold text-slate-900">
              Option group
            </label>
            <select
              id="option-group-select"
              value={group}
              onChange={(e) => switchGroup(e.target.value as OptionGroupKey)}
              className="mt-2 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900"
            >
              {OPTION_GROUPS.map((g) => (
                <option key={g.key} value={g.key}>
                  {g.label} ({countFor(g.key)})
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-slate-500">
              {options.length} options in total across {OPTION_GROUPS.length} groups.
            </p>
          </div>

          <nav aria-label="Option groups" className="p-2">
            {OPTION_GROUPS.map((g) => {
              const active = group === g.key;
              return (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => switchGroup(g.key)}
                  aria-current={active ? "true" : undefined}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-semibold ${
                    active ? "bg-navy text-white" : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span>{g.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {countFor(g.key)}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="border-t border-slate-100 px-5 py-4 text-xs leading-relaxed text-slate-500">
            <p className="font-bold text-slate-700">✓ Saved automatically in the store database.</p>
            <p className="mt-1">
              A new option appears in the product edit form unticked — tick it there to offer it on
              that product.
            </p>
            <button
              type="button"
              onClick={resetAll}
              className="mt-3 cursor-pointer text-xs font-bold text-navy underline"
            >
              Reset all groups to defaults
            </button>
          </div>
        </AdminCard>

        {/* ---- Main: table for the selected group ---- */}
        <AdminCard>
          <AdminCardHeader
            title={`${groupMeta.label} (${fullList.length})`}
            subtitle={groupMeta.hint}
            action={
              <span className="text-xs font-semibold text-slate-500">
                {query ? `${list.length} of ${fullList.length} options` : `${fullList.length} options`}
              </span>
            }
          />

          {/* Table toolbar */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-3">
            <div className="relative min-w-0 flex-1 sm:max-w-xs">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                ⌕
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${groupMeta.label.toLowerCase()}…`}
                aria-label={`Search ${groupMeta.label}`}
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-8 text-sm"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-full px-1.5 text-sm font-bold text-slate-500 hover:bg-slate-100"
                >
                  ×
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={addOption}
              className="cursor-pointer rounded-lg bg-forge px-4 py-2 text-sm font-bold text-white hover:bg-orange-600"
            >
              + Add {SINGULAR[group]}
            </button>
            <button
              type="button"
              onClick={resetGroup}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:border-slate-400 hover:bg-slate-50"
            >
              Reset this group
            </button>
            {saveState === "saved" && (
              <span className="text-sm font-bold text-green-700">✓ Saved automatically.</span>
            )}
            {saveState === "pending" && (
              <span className="text-sm text-slate-500">Saving…</span>
            )}
            {saveState === "blocked" && (
              <span className="text-sm font-bold text-red-600">
                Not saved yet — fix the errors below.
              </span>
            )}
          </div>

          {errors.length > 0 && (
            <div className="mx-5 mt-4 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">
              {errors.map((e) => (
                <p key={e}>• {e}</p>
              ))}
            </div>
          )}

          {list.length === 0 ? (
            <div className="px-5 py-10 text-center">
              {query ? (
                <>
                  <p className="text-sm font-semibold text-slate-700">
                    No options match “{search}”.
                  </p>
                  <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                    Try a different search, or clear it to see all {fullList.length}{" "}
                    {groupMeta.label.toLowerCase()}.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="mt-4 cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-navy"
                  >
                    Clear search
                  </button>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-slate-700">
                    No {groupMeta.label.toLowerCase()} yet.
                  </p>
                  <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                    Add your first {SINGULAR[group]} — it will appear in the product edit form
                    unticked, ready to tick for the products it applies to.
                  </p>
                  <button
                    type="button"
                    onClick={addOption}
                    className="mt-4 cursor-pointer rounded-lg bg-forge px-4 py-2 text-sm font-bold text-white"
                  >
                    + Add {SINGULAR[group]}
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
                    <th scope="col" className="w-10 px-4 py-3 font-semibold">#</th>
                    <th scope="col" className="px-3 py-3 font-semibold">Label *</th>
                    <th scope="col" className="w-36 px-3 py-3 font-semibold">Price add-on ($)</th>
                    {isColourGroup && (
                      <th scope="col" className="w-44 px-3 py-3 font-semibold">Colour</th>
                    )}
                    <th scope="col" className="w-28 px-3 py-3 font-semibold">Status</th>
                    <th scope="col" className="w-20 px-3 py-3 font-semibold">Order</th>
                    <th scope="col" className="w-28 px-3 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((o) => {
                    const pos = fullList.findIndex((x) => x.id === o.id);
                    const isNew = o.id === newId;
                    return (
                      <tr key={o.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-semibold text-slate-500">{pos + 1}</td>
                        <td className="px-3 py-2.5">
                          <input
                            value={o.label}
                            autoFocus={isNew}
                            onChange={(e) => update(o.id, { label: e.target.value })}
                            placeholder={
                              group === "lengths"
                                ? "e.g. 36 in"
                                : group === "bandColours"
                                  ? "e.g. Navy"
                                  : "e.g. Carabiner"
                            }
                            aria-label="Option label"
                            className="w-full min-w-32 rounded-lg border border-slate-300 px-3 py-2"
                          />
                        </td>
                        <td className="px-3 py-2.5">
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={o.add}
                            onChange={(e) => update(o.id, { add: Math.max(0, Number(e.target.value) || 0) })}
                            aria-label="Price add-on in dollars"
                            className="w-24 rounded-lg border border-slate-300 px-3 py-2"
                          />
                          <span className="ml-2 whitespace-nowrap text-xs text-slate-500">
                            {o.add > 0 ? `Buyer sees +${money(o.add)}` : "No extra charge"}
                          </span>
                        </td>
                        {isColourGroup && (
                          <td className="px-3 py-2.5">
                            <span className="flex items-center gap-2">
                              <span
                                className="inline-block h-6 w-6 shrink-0 rounded-full border border-slate-300"
                                style={{ backgroundColor: HEX_RE.test(o.hex) ? o.hex : "#e2e8f0" }}
                                title={o.hex || "No colour set"}
                              />
                              {group === "bandColours" && (
                                <input
                                  type="color"
                                  value={HEX_RE.test(o.hex) ? o.hex : "#2563eb"}
                                  onChange={(e) => update(o.id, { hex: e.target.value })}
                                  aria-label="Colour picker"
                                  className="h-9 w-10 cursor-pointer rounded border border-slate-300"
                                />
                              )}
                              <input
                                value={o.hex}
                                onChange={(e) => update(o.id, { hex: e.target.value })}
                                placeholder="#1e3a5f"
                                aria-label="Hex colour"
                                className="w-24 rounded-lg border border-slate-300 px-2 py-2"
                              />
                            </span>
                          </td>
                        )}
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => toggleActive(o.id)}
                            className={`cursor-pointer whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-bold ${
                              o.active
                                ? "border-green-600 text-green-700"
                                : "border-slate-300 text-slate-500"
                            }`}
                          >
                            {o.active ? "Active" : "Disabled"}
                          </button>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => move(o.id, -1)}
                              disabled={pos === 0}
                              aria-label="Move up"
                              className="cursor-pointer rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              onClick={() => move(o.id, 1)}
                              disabled={pos === fullList.length - 1}
                              aria-label="Move down"
                              className="cursor-pointer rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              ↓
                            </button>
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          {confirmDelete === o.id ? (
                            <span className="flex flex-wrap items-center gap-1 text-xs">
                              <button
                                type="button"
                                onClick={() => remove(o.id)}
                                className="cursor-pointer rounded-lg bg-red-600 px-2 py-1.5 font-bold text-white"
                              >
                                Yes, delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDelete(null)}
                                className="cursor-pointer rounded-lg border border-slate-300 px-2 py-1.5 font-bold text-slate-700"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(o.id)}
                              className="cursor-pointer text-xs font-bold text-red-600 underline"
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {isColourGroup && group === "imprintColours" && (
            <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
              Imprint colours are shown as text buttons in Step 4 — the hex is kept for reference
              only, no swatch is shown to buyers.
            </p>
          )}
        </AdminCard>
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
