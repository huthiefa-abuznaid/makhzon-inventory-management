"use client";

import { PackageSearch } from "lucide-react";
import { usePreferences } from "@/hooks/use-preferences";

export function Placeholder({ title, description }) {
  const { t } = usePreferences();
  return (
    <section className="grid min-h-[32rem] place-items-center">
      <div className="grid max-w-xl justify-items-center gap-4 rounded-2xl border bg-card p-8 text-center shadow-sm">
        <span className="grid size-14 place-items-center rounded-2xl bg-highlight text-primary">
          <PackageSearch size={28} aria-hidden="true" />
        </span>
        <h1 className="text-2xl font-bold">{t[title]}</h1>
        <p className="text-muted-foreground">{t[description]}</p>
      </div>
    </section>
  );
}
