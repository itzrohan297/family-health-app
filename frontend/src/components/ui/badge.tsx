import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[#237C70] text-white hover:bg-[#1f6f64] dark:bg-[#38A394] dark:text-[#0D1C1A]",
        forest:
          "border-transparent bg-[#123F3A] text-white hover:bg-[#0e322e] dark:bg-[#DDF2E8] dark:text-[#123F3A]",
        secondary:
          "border-transparent bg-[#EEF4EF] text-[#123F3A] dark:bg-[#193833] dark:text-[#DDF2E8]",
        mint:
          "border-transparent bg-[#DDF2E8] text-[#123F3A] dark:bg-[#193833] dark:text-[#DDF2E8]",
        success:
          "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300",
        warning:
          "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-300",
        destructive:
          "border-red-200 bg-red-50 text-red-800 dark:border-red-800/40 dark:bg-red-950/40 dark:text-red-300",
        outline:
          "border-[#E3EAE5] text-[#263633] dark:border-white/10 dark:text-[#EEF4EF]",
      },
      size: {
        sm: "px-2 py-0.2 text-[10px]",
        default: "px-2.5 py-0.5 text-xs",
        lg: "px-3 py-1 text-sm font-medium",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant, size }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
