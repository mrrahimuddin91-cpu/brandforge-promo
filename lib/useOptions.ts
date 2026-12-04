"use client";

// Live configurator options for client components: re-reads the admin
// store when the admin saves it (kept separate from lib/options.ts,
// which the Stripe server route also imports and which must stay
// free of React hooks).
// v8.5: after mount, the hook also fetches GET /api/config-options
// (MongoDB-first on the server) and merges it in — MongoDB wins when
// this browser still holds the untouched seeded options; an admin edit
// made in this browser wins for its options. If MongoDB is
// unconfigured/empty/unreachable the API returns the seed, so the
// merge is a no-op and the configurator works as before.
import { useEffect, useState } from "react";
import {
  loadConfigOptions,
  OPTIONS_CHANGED_EVENT,
  type ConfigOption,
} from "./options";
import { fetchMongoConfigOptions, mergeMongoConfigOptions } from "./storeApi";

export function useConfigOptions(): ConfigOption[] {
  const [options, setOptions] = useState<ConfigOption[]>(() => loadConfigOptions());
  useEffect(() => {
    const refresh = () => setOptions(loadConfigOptions());
    window.addEventListener("storage", refresh);
    window.addEventListener(OPTIONS_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(OPTIONS_CHANGED_EVENT, refresh);
    };
  }, []);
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
  return options;
}
