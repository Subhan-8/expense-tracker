import * as React from "react";
import * as Watermelon from "@/components/ui/card";
import { cn } from "@/lib/utils";

/* App layout on top of the Watermelon UI card: divided header, tighter padding, h2 titles. */
type DivProps = React.ComponentProps<"div">;

export function Card({ className, ...props }: DivProps) {
  return <Watermelon.Card className={cn("gap-0 py-0", className)} {...props} />;
}

export function CardHeader({ className, ...props }: DivProps) {
  return (
    <Watermelon.CardHeader
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 [.border-b]:pb-4",
        className
      )}
      {...props}
    />
  );
}

export function CardTitle({ children }: { children: React.ReactNode }) {
  return (
    <Watermelon.CardTitle className="text-base leading-6 tracking-tight">
      <h2>{children}</h2>
    </Watermelon.CardTitle>
  );
}

export function CardContent({ className, ...props }: DivProps) {
  return <Watermelon.CardContent className={cn("p-5", className)} {...props} />;
}
