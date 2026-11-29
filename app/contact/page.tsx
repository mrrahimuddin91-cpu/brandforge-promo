"use client";

import { useState } from "react";

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  if (sent) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-3xl font-black text-navy">Message received</h1>
        <p className="mt-3 text-slate-600">
          Thank you, {name || "there"}. We will reply to {email} within one business day.
          (In this version the message is shown here only — it is not sent to a server yet.)
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-black text-navy">Contact Us</h1>
      <p className="mt-3 text-slate-600">
        Email us any time: <a className="font-bold text-forge underline" href="mailto:sales@brandforgepromo.com">sales@brandforgepromo.com</a> (orders &amp; quotes) or{" "}
        <a className="font-bold text-forge underline" href="mailto:support@brandforgepromo.com">support@brandforgepromo.com</a> (help with an existing order).
      </p>
      <form className="mt-8 space-y-4" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
        <div>
          <label htmlFor="name" className="font-bold text-navy">Name *</label>
          <input id="name" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label htmlFor="email" className="font-bold text-navy">Email *</label>
          <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label htmlFor="message" className="font-bold text-navy">Message *</label>
          <textarea id="message" required rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="How can we help?" />
        </div>
        <button type="submit" className="cursor-pointer rounded-lg bg-forge px-6 py-3 font-bold text-white hover:bg-orange-600">Send Message</button>
        <p className="text-xs text-slate-500">Demo form in v1 — no message is sent to a server yet.</p>
      </form>
    </div>
  );
}
