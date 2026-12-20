"use client";

import { createContext, useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { preferenceChoices } from "@/config/navigation";
import { readPreference, savePreference } from "@/lib/storage";
import en from "@/i18n/en";
import ar from "@/i18n/ar";

export const PreferencesContext = createContext(null);

const defaults = {
  language: "en",
  theme: "system",
  sidebar: "expanded",
  productView: "table",
  density: "comfortable",
};

export function PreferencesProvider({ children }) {
  const [prefs, setPrefs] = useState(defaults);
  const [systemTheme, setSystemTheme] = useState("light");
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setSystemTheme(media.matches ? "dark" : "light");
    // Restore browser-only preferences after mount to avoid hydration mismatches.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrefs({
      language: readPreference("language"),
      theme: readPreference("theme"),
      sidebar: readPreference("sidebar"),
      productView: readPreference("productView"),
      density: readPreference("density"),
    });
    sync();
    setReady(true);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const resolvedTheme = prefs.theme === "system" ? systemTheme : prefs.theme;

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = prefs.language;
    document.documentElement.dir = prefs.language === "ar" ? "rtl" : "ltr";
    document.documentElement.dataset.theme = resolvedTheme;
  }, [ready, prefs.language, resolvedTheme]);

  const choose = useCallback((key, value) => {
    if (!preferenceChoices[key]?.includes(value)) return;
    setPrefs((current) => ({ ...current, [key]: value }));
    savePreference(key, value);
  }, []);

  const value = useMemo(() => ({
    ...prefs,
    resolvedTheme,
    choose,
    t: prefs.language === "ar" ? ar : en,
  }), [prefs, resolvedTheme, choose]);

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}
