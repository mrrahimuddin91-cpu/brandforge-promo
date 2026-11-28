"use client";

// Live configurator options for client components: re-reads the admin
// store when the admin saves it (kept separate from lib/options.ts,
// which the Stripe server route also imports and which must stay
// free of React hooks).
import { useEffect, useState } from "react";
import {
  loadConfigOptions,
  OPTIONS_CHANGED_EVENT,
  type ConfigOption,
} from "./options";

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
  return options;
}
