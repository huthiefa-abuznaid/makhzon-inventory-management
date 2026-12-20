import { Warehouse } from "lucide-react";

export function Logo({ compact = false }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-white shadow-sm">
        <Warehouse size={22} aria-hidden="true" />
      </span>
      {!compact && (
        <div className="min-w-0">
          <strong className="block text-base leading-tight">Makhzon</strong>
          <span className="block text-xs text-muted-foreground">مخزون</span>
        </div>
      )}
    </div>
  );
}
