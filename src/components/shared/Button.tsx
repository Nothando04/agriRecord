import { cn } from "@/src/lib/utils";
import { Loader2 } from "lucide-react";
import { ButtonHTMLAttributes, forwardRef } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', loading, disabled, children, ...props }, ref) => {
    const variants = {
      primary: "bg-brand-primary text-white hover:bg-brand-primary-light shadow-lg shadow-brand-primary/10",
      secondary: "bg-brand-secondary text-white hover:opacity-90 shadow-lg shadow-brand-secondary/10",
      danger: "bg-brand-danger text-white hover:opacity-90 shadow-lg shadow-brand-danger/10",
      ghost: "hover:bg-slate-100 text-slate-700",
      outline: "border-2 border-brand-primary/20 text-brand-primary hover:bg-brand-primary/5",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand-primary focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none active:scale-95",
          variants[variant],
          className
        )}
        {...props}
      >
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
