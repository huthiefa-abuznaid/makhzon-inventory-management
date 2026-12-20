"use client";

import { usePreferences } from "@/hooks/use-preferences";

export default function Settings() {
  const { t, language, theme, sidebar, productView, density, choose } = usePreferences();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t.settings}</h1>
        <p className="mt-1 text-muted-foreground">{t.settingsPlaceholder}</p>
      </div>
      <section className="grid gap-4 rounded-2xl border bg-card p-5 md:grid-cols-3" aria-label={t.preferences}>
        <label className="grid gap-2 text-sm font-medium">
          {t.language}
          <select
            aria-label={t.language}
            value={language}
            onChange={(event) => choose("language", event.target.value)}
          >
            <option value="en">English</option>
            <option value="ar">العربية</option>
          </select>
        </label>
        <label className="grid gap-2 text-sm font-medium">
          {t.theme}
          <select
            aria-label={t.theme}
            value={theme}
            onChange={(event) => choose("theme", event.target.value)}
          >
            <option value="system">{t.system}</option>
            <option value="light">{t.light}</option>
            <option value="dark">{t.dark}</option>
          </select>
        </label>
        <label className="grid gap-2 text-sm font-medium">
          {t.sidebar}
          <select
            aria-label={t.sidebar}
            value={sidebar}
            onChange={(event) => choose("sidebar", event.target.value)}
          >
            <option value="expanded">{t.expanded}</option>
            <option value="collapsed">{t.collapsed}</option>
          </select>
        </label>
        <label className="grid gap-2 text-sm font-medium">
          {t.productView}
          <select aria-label={t.productView} value={productView} onChange={(event)=>choose("productView",event.target.value)}>
            <option value="table">{t.tableView}</option>
            <option value="cards">{t.cardView}</option>
          </select>
        </label>
        <label className="grid gap-2 text-sm font-medium">
          {t.density}
          <select aria-label={t.density} value={density} onChange={(event)=>choose("density",event.target.value)}>
            <option value="comfortable">{t.comfortable}</option>
            <option value="compact">{t.compact}</option>
          </select>
        </label>
        <p className="md:col-span-3 text-sm text-muted-foreground">{t.preferenceSaved}</p>
        <p className="md:col-span-3 text-sm">
          <strong>{t.currency}:</strong> {t.ils}
        </p>
      </section>
    </div>
  );
}
