"use client";

import { Suspense, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ADMIN_AUTH_KEY, ADMIN_PASSWORD } from "@/lib/admin";
import { AdminIcon, type IconName } from "@/components/admin/AdminUI";

type NavItem = { href: string; label: string; icon: IconName };
type NavGroup = { label: string; items: NavItem[] };

const NAV_GROUPS: NavGroup[] = [
  { label: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: "dashboard" }] },
  {
    label: "Store",
    items: [
      { href: "/admin/orders", label: "Orders", icon: "orders" },
      { href: "/admin/products", label: "Products", icon: "products" },
      { href: "/admin/options", label: "Options", icon: "options" },
      { href: "/admin/delivery", label: "Delivery", icon: "delivery" },
    ],
  },
  {
    label: "Customers",
    items: [
      { href: "/admin/proofs", label: "Proofs", icon: "proofs" },
      { href: "/admin/customers", label: "Customers", icon: "customers" },
    ],
  },
  { label: "Settings", items: [{ href: "/admin/settings", label: "Settings", icon: "settings" }] },
];

const PAGE_TITLES: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/orders": "Orders",
  "/admin/products": "Products",
  "/admin/options": "Configurator options",
  "/admin/delivery": "Delivery options",
  "/admin/proofs": "Proofs",
  "/admin/customers": "Customers",
  "/admin/settings": "Settings",
};

function SidebarContent({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <Link href="/admin" onClick={onNavigate} className="flex items-center gap-2.5 px-5 pb-2 pt-6">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy text-lg font-black text-white">B</span>
        <span className="leading-tight">
          <span className="block text-[17px] font-extrabold tracking-tight text-slate-900">BrandForge</span>
          <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-forge">Admin</span>
        </span>
      </Link>
      <nav className="mt-4 flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">{group.label}</p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(`${item.href}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-semibold transition-colors ${
                      active ? "bg-navy text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <AdminIcon name={item.icon} className="h-[18px] w-[18px] shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-slate-200 px-3 py-4">
        <Link href="/" className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900">
          <AdminIcon name="store" className="h-[18px] w-[18px]" /> View store
        </Link>
        <p className="mt-3 px-2.5 text-xs leading-relaxed text-slate-400">
          gleeful-rugelach-34c118.netlify.app
        </p>
      </div>
    </div>
  );
}

function AdminShellInner({ children }: { children: ReactNode }) {
  const [authed, setAuthed] = useState(
    () => typeof window !== "undefined" && sessionStorage.getItem(ADMIN_AUTH_KEY) === "1",
  );
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const pathname = usePathname();
  const router = useRouter();

  function login(e: FormEvent) {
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

  /** Top-bar search: filters the list on the Orders or Products page. */
  function runSearch(e: FormEvent) {
    e.preventDefault();
    const q = search.trim();
    if (!q) return;
    window.dispatchEvent(new CustomEvent("brandforge-admin-search", { detail: q }));
    if (pathname !== "/admin/orders" && pathname !== "/admin/products") {
      router.push("/admin/orders");
    }
    setMobileOpen(false);
  }

  if (!authed) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-slate-100 px-4 py-16">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <p className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy text-xl font-black text-white">B</span>
              <span className="text-xl font-extrabold tracking-tight text-slate-900">BrandForge Admin</span>
            </p>
            <p className="mt-3 text-sm text-slate-500">Sign in to manage orders, products and proofs.</p>
            <form onSubmit={login} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-password" className="text-sm font-semibold text-slate-700">Admin password</label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/20"
                  placeholder="Enter admin password"
                  autoComplete="current-password"
                />
              </div>
              {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
              <button type="submit" className="w-full rounded-lg bg-navy px-4 py-3 text-sm font-bold text-white hover:bg-slate-800">
                Sign in
              </button>
            </form>
          </div>
          <p className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-500">
            Demo gate: this password check is client-side only and is not production security.
            It must be replaced by real auth with the Medusa backend before real customer data is stored here.
          </p>
          <p className="mt-3 text-center text-sm">
            <Link href="/" className="font-semibold text-forge">← Back to the store</Link>
          </p>
        </div>
      </div>
    );
  }

  const pageTitle = PAGE_TITLES[pathname] ?? "Admin";

  return (
    <div className="min-h-[70vh] bg-[#f6f7f9]">
      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-slate-900/50" />
          <div className="absolute inset-y-0 left-0 w-64 bg-white shadow-xl">
            <div className="flex justify-end p-3">
              <button type="button" aria-label="Close menu" onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
                <AdminIcon name="close" className="h-5 w-5" />
              </button>
            </div>
            <SidebarContent pathname={pathname} onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-[1400px]">
        {/* Desktop sidebar */}
        <aside className="admin-chrome sticky top-0 hidden h-screen w-60 shrink-0 border-r border-slate-200 bg-white lg:block">
          <SidebarContent pathname={pathname} />
        </aside>

        <div className="min-w-0 flex-1">
          {/* Top bar */}
          <header className="admin-chrome sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
              <button type="button" aria-label="Open menu" onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden">
                <AdminIcon name="menu" className="h-5 w-5" />
              </button>
              <p className="text-sm font-semibold text-slate-900">
                {pageTitle}
                <span className="ml-2 hidden text-xs font-normal text-slate-400 sm:inline">BrandForge Promo</span>
              </p>
              <form onSubmit={runSearch} className="relative ml-auto hidden w-72 sm:block">
                <AdminIcon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search orders or products…"
                  aria-label="Search orders or products"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy/20"
                />
              </form>
              <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-500 md:inline-flex">
                v7 · browser admin
              </span>
              <button type="button" onClick={logout} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50" title="Sign out">
                <AdminIcon name="logout" className="h-4 w-4" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
            {/* Mobile search */}
            <form onSubmit={runSearch} className="relative px-4 pb-3 sm:hidden">
              <AdminIcon name="search" className="pointer-events-none absolute left-7 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search orders or products…"
                aria-label="Search orders or products"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-navy focus:bg-white focus:outline-none"
              />
            </form>
          </header>

          <main className="px-4 py-6 sm:px-6 lg:px-8">
            <div className="admin-chrome mb-5 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs leading-relaxed text-slate-500 shadow-sm">
              <AdminIcon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <p>
                <strong className="font-semibold text-slate-700">Browser admin (v7).</strong> Orders, product
                edits, configurator options, delivery options and settings are saved in this browser only.
                Stripe payments run server-side (secret key in a Netlify env var, never stored here).
                Real server storage and email come with Medusa.
              </p>
            </div>
            {children}
          </main>
        </div>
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
