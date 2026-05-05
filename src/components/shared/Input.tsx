import { cn } from "@/src/lib/utils";
import { InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, ...props }, ref) => {
    return (
      <div className="space-y-2 w-full text-left">
        {label && (
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-1">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={cn(
            "flex h-12 w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary disabled:cursor-not-allowed disabled:opacity-50 transition-all",
            error && "border-brand-danger focus:ring-brand-danger/20 focus:border-brand-danger",
            className
          )}
          {...props}
        />
        {error && (
          <p className="text-[11px] font-semibold text-brand-danger ml-1 uppercase">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
