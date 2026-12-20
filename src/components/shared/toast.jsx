"use client";

import { useEffect } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { usePreferences } from "@/hooks/use-preferences";

export function Toast({ message, close, variant = "success" }) {
  const { t } = usePreferences();
  useEffect(() => {
    const timer=setTimeout(close,3500);
    return ()=>clearTimeout(timer);
  },[close]);
  return (
    <div role={variant === "error" ? "alert" : "status"} className="fixed bottom-4 end-4 z-[70] flex max-w-[90vw] items-center gap-3 rounded-xl border bg-card p-4 text-sm shadow-xl">
      {variant === "error" ? <CircleAlert className="text-destructive" size={20} /> : <CircleCheck className="text-success" size={20} />}
      {t[message] || message}
    </div>
  );
}
