import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide",
  {
    variants: {
      variant: {
        success: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
        warning: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
        danger: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20",
        neutral: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
