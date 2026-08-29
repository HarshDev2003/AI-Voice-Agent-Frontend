// Lightweight spinner — used inline in buttons and loaders across the app.
// See `docs/Phase 1 — Frontend Implementation.md` §4 (components/Spinner).

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface SpinnerProps {
  className?: string;
  size?: number;
  label?: string;
}

export function Spinner({ className, size = 20, label }: SpinnerProps) {
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn("inline-flex items-center gap-2", className)}
    >
      <Loader2
        className="animate-spin text-accent"
        style={{ width: size, height: size }}
        aria-hidden="true"
      />
      {label ? <span className="text-sm text-muted">{label}</span> : null}
    </span>
  );
}
