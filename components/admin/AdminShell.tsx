"use client";

import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ADMIN_AUTH_KEY, ADMIN_PASSWORD } from "@/lib/admin";

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/options", label: "Options" },
  { href: "/admin/delivery", label: "Delivery" },
  { href: "/admin/proofs", label: "Proofs" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/settings", label: "Settings" },
];

function AdminShellInner({ children }: { children: ReactNode }) {
  // Lazy initialiser reads sessionStorage once; no effect needed.
  const [authed, setAuthed] = useState(
    () => typeof window !== "undefined" && sessionStorage.getItem(ADMIN_AUTH_KEY) === "1",
  );
  const [ready] = useState(true);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const pathname = usePathname();
  const router = useRouter();

  function login(e: React.FormEvent) {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      sessionStorage.setItem(ADMIN_AUTH_KEY, "1");
      setAuthed(true);
      setError("");
    } else {
      setError("Incorrect password. Please try again.");
    }
  }

  function logout() {
    sessionStorage.removeItem(ADMIN_AUTH_KEY);
    setAuthed(false);
    router.push("/admin");
  }

  if (!ready) {
    return <div className="mx-auto max-w-7xl px-4 py-16 text-slate-500">Loading admin…</div>;
  }

  if (!authed) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <p className="text-center text-3xl font-black text-navy">BrandForge Admin</p>
        <p className="mt-2 text-center text-slate-600">
          Sign in to manage orders, products and proofs.
        </p>
        <form onSubmit={login} className="mt-8 space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <label htmlFor="admin-password" className="font-bold text-navy">Admin password</label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="Enter admin password"
              autoComplete="current-password"
            />
          </div>
          {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
          <button type="submit" className="w-full rounded-lg bg-forge px-4 py-3 font-bold text-white hover:bg-orange-600">
            Sign in →
          </button>
        </form>
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
          Demo gate in v2: this password check is client-side only and is not
          production security. It must be replaced by real auth with the
          Medusa backend before real customer data is stored here.
        </p>
        <p className="mt-3 text-center text-sm">
          <Link href="/" className="font-bold text-forge underline">← Back to the store</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-7xl gap-0 px-0 sm:px-4">
      <aside className="w-48 shrink-0 border-r border-slate-200 bg-slate-50 px-3 py-6 sm:w-56">
        <p className="px-2 text-lg font-black text-navy">BrandForge</p>
        <p className="px-2 text-[11px] font-bold uppercase tracking-[0.2em] text-forge">Admin</p>
        <nav className="mt-6 space-y-1">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`block rounded-lg px-3 py-2 text-sm font-bold ${
                pathname === item.href ? "bg-navy text-white" : "text-slate-700 hover:bg-slate-200"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-8 space-y-2 px-2 text-sm">
          <Link href="/" className="block font-bold text-forge underline">View store →</Link>
          <button type="button" onClick={logout} className="block font-bold text-slate-600 underline">
            Sign out
          </button>
        </div>
      </aside>
      <div className="min-w-0 flex-1 px-4 py-6 sm:px-6">
        <p className="rounded-lg bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
          <strong>v6 browser admin:</strong> orders, product edits,
          configurator options, delivery options and settings are saved in
          this browser only. Stripe payments run server-side (secret key in
          a Netlify env var, never stored here). Real server storage and
          email come with Medusa.
        </p>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export default function AdminShell({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-16 text-slate-500">Loading admin…</div>}>
      <AdminShellInner>{children}</AdminShellInner>
    </Suspense>
  );
}
