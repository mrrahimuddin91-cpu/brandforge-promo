"use client";

import { useEffect, useState } from "react";
import { AdminPageHeader } from "@/components/admin/AdminUI";
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  type StoreSettings,
} from "@/lib/admin";
import { fetchMongoSettings, saveSettingsToApi } from "@/lib/storeApi";

const NOT_IN_V2 = [
  "Real authentication — the admin password is a client-side demo gate, not production security.",
  "Server order storage — orders now also live in MongoDB (v8.5); orders placed before the switch still live only in the browser they were placed in.",
  "Email sending — proofs, order confirmations and tracking emails are not sent automatically yet.",
  "Medusa backend — products, orders, customers, delivery and configurator options are now in MongoDB (v8.5); real auth and email sending are still to come.",
  "Search, customer accounts, reviews and reseller / drop-ship accounts.",
];

type StripeStatus = { configured: boolean; mode: "live" | "test" | "not_configured" };

export default function AdminSettings() {
  const [settings, setSettings] = useState<StoreSettings>(() => loadSettings());
  const [saved, setSaved] = useState(false);
  const [stripeStatus, setStripeStatus] = useState<StripeStatus | null>(null);
  const [testKey, setTestKey] = useState("");
  const [testResult, setTestResult] = useState("");
  const [testing, setTesting] = useState(false);
  const [copied, setCopied] = useState(false);

  function checkStripe() {
    fetch("/api/stripe-status")
      .then((r) => r.json())
      .then((s) => setStripeStatus(s as StripeStatus))
      .catch(() => setStripeStatus({ configured: false, mode: "not_configured" }));
  }

  useEffect(() => {
    checkStripe();
  }, []);

  // v8.5: settings also live in MongoDB — fetch them after mount. The
  // database wins when this browser still holds the untouched defaults;
  // otherwise the settings edited in this browser stay.
  useEffect(() => {
    let cancelled = false;
    void fetchMongoSettings().then((mongo) => {
      if (cancelled || !mongo) return;
      setSettings((current) => {
        const untouched =
          current.storeName === DEFAULT_SETTINGS.storeName &&
          current.contactEmail === DEFAULT_SETTINGS.contactEmail &&
          current.freeShippingThreshold === DEFAULT_SETTINGS.freeShippingThreshold &&
          current.supportNote === DEFAULT_SETTINGS.supportNote &&
          current.stripePublishableKey === DEFAULT_SETTINGS.stripePublishableKey &&
          current.stripeMode === DEFAULT_SETTINGS.stripeMode;
        return untouched ? mongo : current;
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function save() {
    saveSettings(settings);
    void saveSettingsToApi(settings);
    setSaved(true);
  }

  async function testKeyNow() {
    setTesting(true);
    setTestResult("");
    try {
      const res = await fetch("/api/stripe-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secretKey: testKey }),
      });
      const data = (await res.json()) as { ok?: boolean; mode?: string; error?: string; message?: string };
      setTestResult(
        data.ok
          ? `✓ Key works (${data.mode} mode). ${data.message ?? ""} It was NOT saved anywhere — paste it in Netlify to use it live.`
          : `✗ ${data.error ?? "Key check failed."}`,
      );
      setTestKey("");
    } catch {
      setTestResult("✗ Could not reach the server to test the key.");
    }
    setTesting(false);
  }

  async function copyEnvName() {
    try {
      await navigator.clipboard.writeText("STRIPE_SECRET_KEY");
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Settings"
        subtitle="Store settings — saved in the store database, so every device sees the same settings. This browser keeps a copy as fallback."
      />

      <div className="mt-6 max-w-2xl space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <label className="block text-sm font-bold text-navy">
          Store name
          <input
            value={settings.storeName}
            onChange={(e) => { setSettings({ ...settings, storeName: e.target.value }); setSaved(false); }}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
          />
        </label>
        <label className="block text-sm font-bold text-navy">
          Contact email
          <input
            type="email"
            value={settings.contactEmail}
            onChange={(e) => { setSettings({ ...settings, contactEmail: e.target.value }); setSaved(false); }}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
          />
        </label>
        <label className="block text-sm font-bold text-navy">
          Free-shipping threshold ($)
          <input
            type="number"
            min="0"
            step="1"
            value={settings.freeShippingThreshold}
            onChange={(e) => { setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) || 0 }); setSaved(false); }}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
          />
        </label>
        <label className="block text-sm font-bold text-navy">
          Support note
          <textarea
            value={settings.supportNote}
            onChange={(e) => { setSettings({ ...settings, supportNote: e.target.value }); setSaved(false); }}
            rows={3}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
          />
        </label>
        <div className="flex items-center gap-3">
          <button type="button" onClick={save} className="rounded-lg bg-forge px-6 py-3 font-bold text-white hover:bg-orange-600">
            Save settings
          </button>
          {saved && <span className="text-sm font-bold text-green-700">Saved in the store database.</span>}
        </div>
      </div>

      {/* Payments — Stripe (v5) */}
      <h2 className="mt-8 text-lg font-black text-navy">Payments — Stripe</h2>
      <div className="mt-3 max-w-2xl space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <p className="text-sm text-slate-600">
          Card payments run through Stripe Checkout (hosted by Stripe — cards,
          Apple Pay, Google Pay). No card details ever touch this site.
        </p>
        <p className="rounded-lg bg-sky-50 p-3 text-sm font-bold text-sky-900">
          Status:{" "}
          {stripeStatus === null
            ? "Checking…"
            : stripeStatus.configured
              ? stripeStatus.mode === "live"
                ? "● Connected — LIVE mode (real payments)"
                : "● Connected — TEST mode (test cards only, no real money)"
              : "○ Not connected — Pay Now is hidden at checkout; Pay Later still works"}
          <button type="button" onClick={checkStripe} className="ml-3 text-xs font-bold underline">
            Check connection
          </button>
        </p>
        <label className="block text-sm font-bold text-navy">
          Stripe mode (label only — the real mode follows the secret key in Netlify)
          <select
            value={settings.stripeMode}
            onChange={(e) => { setSettings({ ...settings, stripeMode: e.target.value as "test" | "live" }); setSaved(false); }}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
          >
            <option value="test">Test — use test cards, no real money</option>
            <option value="live">Live — real payments</option>
          </select>
        </label>
        <label className="block text-sm font-bold text-navy">
          Stripe publishable key (pk_test_… or pk_live_…)
          <input
            value={settings.stripePublishableKey}
            onChange={(e) => { setSettings({ ...settings, stripePublishableKey: e.target.value.trim() }); setSaved(false); }}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
            placeholder="pk_test_…"
            autoComplete="off"
          />
        </label>
        <p className="text-xs text-slate-500">
          The publishable key is public by design — it is safe to save here.
          It is used only as a label; the actual payment runs server-side.
        </p>
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
          <p className="text-sm font-bold text-amber-900">
            ⚠ Your Stripe SECRET key (sk_live_…) must NEVER be pasted into this
            admin for storage — anyone who opens this site could steal it and
            charge or refund on your Stripe account.
          </p>
          <p className="mt-2 text-sm text-amber-900">
            Put it in Netlify instead: <strong>Netlify → your site → Site settings →
            Environment variables → add variable</strong>
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <code className="rounded bg-white px-2 py-1 font-bold">STRIPE_SECRET_KEY</code>
            <button type="button" onClick={copyEnvName} className="rounded border border-amber-600 px-2 py-1 text-xs font-bold text-amber-900">
              {copied ? "✓ Copied" : "Copy name"}
            </button>
          </p>
          <p className="mt-2 text-sm text-amber-900">
            Value: your secret key from Stripe Dashboard → Developers → API keys.
            Test first with <code>sk_test_…</code>, then switch the same variable
            to <code>sk_live_…</code> and redeploy (Netlify → Deploys → Trigger deploy).
          </p>
        </div>
        <div>
          <label className="block text-sm font-bold text-navy" htmlFor="stripe-test-key">
            Test a secret key once (test only — NOT saved)
          </label>
          <input
            id="stripe-test-key"
            type="password"
            value={testKey}
            onChange={(e) => setTestKey(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
            placeholder="sk_test_… or sk_live_… (paste, test, it is forgotten)"
            autoComplete="off"
          />
          <button
            type="button"
            onClick={testKeyNow}
            disabled={testing || testKey.trim().length === 0}
            className="mt-2 rounded-lg border border-navy px-4 py-2 text-sm font-bold text-navy hover:bg-slate-50 disabled:opacity-50"
          >
            {testing ? "Testing…" : "Test this key now"}
          </button>
          {testResult && (
            <p className={`mt-2 rounded-lg p-3 text-sm font-semibold ${testResult.startsWith("✓") ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
              {testResult}
            </p>
          )}
          <p className="mt-2 text-xs text-slate-500">
            This sends the key once to the server to check it with Stripe, then
            forgets it. It is never written to localStorage, a file or the repo.
            To actually use the key, put it in the Netlify environment variable above.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={save} className="rounded-lg bg-forge px-6 py-3 font-bold text-white hover:bg-orange-600">
            Save payment settings
          </button>
          {saved && <span className="text-sm font-bold text-green-700">Saved in the store database.</span>}
        </div>
      </div>

      {/* Delivery — link to the delivery admin (v5) */}
      <h2 className="mt-8 text-lg font-black text-navy">Delivery options</h2>
      <div className="mt-3 max-w-2xl rounded-xl border border-slate-200 bg-white p-5">
        <p className="text-sm text-slate-600">
          Delivery speeds and extra charges are managed on their own page —
          e.g. Standard 10 days free, Express 5 days +$14.99, Rush 3 days +$29.99.
          The delivery date is always counted from today.
        </p>
        <a href="/admin/delivery" className="mt-3 inline-block rounded-lg bg-navy px-5 py-3 font-bold text-white">
          Manage delivery options →
        </a>
      </div>

      <h2 className="mt-8 text-lg font-black text-navy">What is NOT in this admin yet</h2>
      <ul className="mt-3 max-w-2xl list-disc space-y-2 rounded-xl border border-slate-200 bg-white p-5 pl-9 text-sm text-slate-700">
        {NOT_IN_V2.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p className="mt-3 max-w-2xl text-sm text-slate-600">
        The Medusa v2 backend replaces the rest: real auth, a
        Postgres database for products/orders/customers, server-side order
        storage and email sending. Stripe payments (v5) already work through
        the Netlify environment variable — see Payments above.
      </p>
    </div>
  );
}
