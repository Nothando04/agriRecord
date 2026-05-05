import { cn } from "@/src/lib/utils";
import { HTMLAttributes, forwardRef } from "react";

export const Card = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "rounded-2xl border border-slate-100 bg-white shadow-soft overflow-hidden",
        className
      )}
      {...props}
    />
  )
);

Card.displayName = "Card";
