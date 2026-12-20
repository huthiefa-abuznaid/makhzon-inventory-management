"use client";

import { useRouter } from "next/navigation";
import { usePreferences } from "@/hooks/use-preferences";
import { Button } from "@/components/ui/button";

export function DatabaseState() {
  const { t } = usePreferences();
  const router = useRouter();
  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-amber-500/40 bg-card p-6 text-center">
      <h1 className="text-xl font-bold">{t.databaseUnavailable}</h1>
      <p className="my-3 text-muted-foreground">{t.databaseUnavailableHelp}</p>
      <Button className="bg-primary text-white" onClick={() => router.refresh()}>
        {t.retry}
      </Button>
    </section>
  );
}
