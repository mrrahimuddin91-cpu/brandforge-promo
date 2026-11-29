// BrandForge admin UI kit (v7) — shared shell pieces, pills, cards and
// page headers so every admin page looks like one professional product.
// No data is invented here: pills and cards only render what is passed in.

import type { ReactNode } from "react";
import Link from "next/link";

// ---- Inline SVG icons (no emoji, no extra dependency) ----
export type IconName =
  | "dashboard" | "orders" | "products" | "options" | "delivery"
  | "proofs" | "customers" | "settings" | "search" | "store" | "logout"
  | "plus" | "link" | "alert" | "check" | "arrow" | "menu" | "close"
  | "money" | "box" | "clock" | "chart";

const PATHS: Record<IconName, ReactNode> = {
  dashboard: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  orders: <><path d="M6 7h12l1.5 13.5a1 1 0 0 1-1 1.1H5.5a1 1 0 0 1-1-1.1L6 7Z" /><path d="M9 10V6a3 3 0 0 1 6 0v4" /></>,
  products: <><path d="m12 2 9 5v10l-9 5-9-5V7l9-5Z" /><path d="M12 22V12M3 7l9 5 9-5" /></>,
  options: <><path d="M4 8h10M18 8h2M4 16h4M12 16h8" /><circle cx="16" cy="8" r="2.2" /><circle cx="10" cy="16" r="2.2" /></>,
  delivery: <><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="18.5" r="1.8" /><circle cx="17" cy="18.5" r="1.8" /></>,
  proofs: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="m4.5 18 4.5-4.5 3 3L16.5 12l3 3" /></>,
  customers: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 5a3.5 3.5 0 0 1 0 6.5M17.5 14.5a6.5 6.5 0 0 1 4 5.5" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.15-1.4l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2.4-1.4L13.8 2h-3.6l-.35 2.6a7 7 0 0 0-2.4 1.4l-2.3-1-2 3.4 2 1.5a7 7 0 0 0 0 2.8l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2.4 1.4l.35 2.6h3.6l.35-2.6a7 7 0 0 0 2.4-1.4l2.3 1 2-3.4-2-1.5c.1-.45.15-.92.15-1.4Z" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  store: <><path d="M4 9 5.5 3h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6" /></>,
  logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  link: <><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></>,
  alert: <><circle cx="12" cy="12" r="9" /><path d="M12 8v4M12 16h.01" /></>,
  check: <><path d="m4.5 12.5 5 5 10-11" /></>,
  arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  money: <><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h.01M18 12h.01" /></>,
  box: <><path d="m12 2 9 5v10l-9 5-9-5V7l9-5Z" /><path d="M12 22V12" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  chart: <><path d="M4 20V10M10 20V4M16 20v-8M22 20H2" /></>,
};

export function AdminIcon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

// ---- Pills: one colour system for the whole admin ----
const STATUS_STYLES: Record<string, string> = {
  New: "bg-sky-100 text-sky-800",
  "Awaiting payment": "bg-amber-100 text-amber-800",
  "Proof Sent": "bg-violet-100 text-violet-800",
  "Proof Approved": "bg-teal-100 text-teal-800",
  "In Production": "bg-orange-100 text-orange-800",
  Shipped: "bg-blue-100 text-blue-800",
  Delivered: "bg-green-100 text-green-800",
  Cancelled: "bg-slate-200 text-slate-600",
};

export function StatusPill({ status }: { status: string }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[status] ?? "bg-slate-100 text-slate-700"}`}>
      {status}
    </span>
  );
}

export function PaymentPill({ paid, label }: { paid: boolean; label: string }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${paid ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
      {label}
    </span>
  );
}

export function SampleBadge() {
  return (
    <span className="ml-2 inline-flex whitespace-nowrap rounded bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">SAMPLE</span>
  );
}

// ---- Layout pieces ----
export function AdminCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}>
      {children}
    </div>
  );
}

export function AdminCardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div>
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function AdminPageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 max-w-3xl text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function AdminButton({ href, onClick, variant = "primary", children, title }: {
  href?: string;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost";
  children: ReactNode;
  title?: string;
}) {
  const cls = variant === "primary"
    ? "bg-navy text-white shadow-sm hover:bg-slate-800"
    : variant === "secondary"
      ? "border border-slate-300 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50"
      : "text-forge hover:bg-orange-50";
  const inner = <span className="inline-flex items-center gap-1.5">{children}</span>;
  const className = `inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold ${cls}`;
  if (href) return <Link href={href} className={className} title={title}>{inner}</Link>;
  return <button type="button" onClick={onClick} className={className} title={title}>{inner}</button>;
}

export function AdminEmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="px-5 py-10 text-center">
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{body}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
