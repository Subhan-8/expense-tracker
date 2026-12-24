import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/* Watermelon UI has no success or warning badge, so tint its outline variant. */
const TONES = {
  success: "border-emerald-600/20 bg-emerald-50 text-emerald-700",
  warning: "border-amber-600/20 bg-amber-50 text-amber-700",
  danger: "border-rose-600/20 bg-rose-50 text-rose-700",
  neutral: "border-slate-500/20 bg-slate-100 text-slate-700",
};

export function StatusBadge({
  tone,
  className,
  ...props
}: React.ComponentProps<"span"> & { tone: keyof typeof TONES }) {
  return (
    <Badge variant="outline" className={cn("font-semibold", TONES[tone], className)} {...props} />
  );
}
