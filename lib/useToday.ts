"use client";

import { useEffect, useState } from "react";

/**
 * Today's date, read client-side after mount. Next.js Cache Components
 * forbids `new Date()` during prerender in client components, so every
 * date-dependent component uses this hook and renders a date-free
 * fallback until it mounts. Kept in its own client file because lib/data.ts
 * is also imported by server components.
 */
export function useToday(): Date | null {
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => {
    // Read the clock in a callback after mount, not during render/prerender.
    const id = requestAnimationFrame(() => setToday(new Date()));
    return () => cancelAnimationFrame(id);
  }, []);
  return today;
}
