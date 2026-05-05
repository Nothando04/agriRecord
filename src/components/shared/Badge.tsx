import { cn } from "@/src/lib/utils";
import { HTMLAttributes } from "react";

interface BadgeProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'outline';
}

export const Badge = ({ className, variant = 'primary', ...props }: BadgeProps) => {
  const variants = {
    primary: "bg-brand-primary/5 text-brand-primary border-brand-primary/10",
    secondary: "bg-brand-secondary/5 text-brand-secondary border-brand-secondary/10",
    success: "bg-emerald-50 text-emerald-700 border-emerald-100",
    warning: "bg-brand-warning/5 text-brand-warning border-brand-warning/10",
    danger: "bg-brand-danger/5 text-brand-danger border-brand-danger/10",
    outline: "bg-transparent text-slate-500 border-slate-100",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-lg border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider transition-colors",
        variants[variant],
        className
      )}
      {...props}
    />
  );
};
