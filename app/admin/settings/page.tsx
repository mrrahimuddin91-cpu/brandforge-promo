"use client";

import { useState } from "react";
import {
  loadSettings,
  saveSettings,
  type StoreSettings,
} from "@/lib/admin";

const NOT_IN_V2 = [
  "Real authentication — the admin password is a client-side demo gate, not production security.",
  "Server order storage — orders live in this browser only (localStorage).",
  "Email sending — proofs, order confirmations and tracking emails are not sent automatically yet.",
  "Stripe / card payments — Pay Now is disabled; See Design, Pay Later is the only checkout flow.",
  "Medusa backend — products, orders, customers and pricing are not yet in a database.",
  "Search, customer accounts, reviews and reseller / drop-ship accounts.",
];

export default function AdminSettings() {
  const [settings, setSettings] = useState<StoreSettings>(() => loadSettings());
  const [saved, setSaved] = useState(false);

  function save() {
    saveSettings(settings);
    setSaved(true);
  }

  return (
    <div>
      <h1 className="text-2xl font-black text-navy">Settings</h1>
      <p className="mt-1 text-slate-600">
        v1 browser settings — saved in this browser only. They are the store
        defaults until the Medusa backend stores them on the server.
      </p>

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
          {saved && <span className="text-sm font-bold text-green-700">Saved in this browser.</span>}
        </div>
      </div>

      <h2 className="mt-8 text-lg font-black text-navy">What is NOT in this admin yet</h2>
      <ul className="mt-3 max-w-2xl list-disc space-y-2 rounded-xl border border-slate-200 bg-white p-5 pl-9 text-sm text-slate-700">
        {NOT_IN_V2.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p className="mt-3 max-w-2xl text-sm text-slate-600">
        The Medusa v2 backend replaces all of the above: real auth, a
        Postgres database for products/orders/customers, server-side order
        storage, email sending and Stripe payments.
      </p>
    </div>
  );
}
