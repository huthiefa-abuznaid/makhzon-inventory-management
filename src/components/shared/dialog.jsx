"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { usePreferences } from "@/hooks/use-preferences";
import { Button } from "@/components/ui/button";

export function Dialog({ title, close, children }) {
  const ref = useRef(null);
  const { t } = usePreferences();
  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    dialog.showModal();
    dialog.querySelector("input,select,button")?.focus();
    return () => {
      dialog.close();
      opener?.focus();
    };
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e)=>{e.preventDefault();close();}}
      className="m-auto max-h-[92dvh] w-[min(92vw,40rem)] rounded-2xl border bg-card p-5 text-foreground shadow-2xl backdrop:bg-slate-950/50">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{title}</h2>
        <Button aria-label={t.close} onClick={close}><X size={19}/></Button>
      </div>
      {children}
    </dialog>
  );
}
