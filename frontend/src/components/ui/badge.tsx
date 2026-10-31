import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[#006241] text-white hover:bg-[#004e34] dark:bg-[#38A394] dark:text-[#0D1C1A]",
        forest:
          "border-transparent bg-[#123F3A] text-white hover:bg-[#0e322e] dark:bg-[#E3FAF2] dark:text-[#123F3A]",
        secondary:
          "border-transparent bg-[#EEF4EF] text-[#123F3A] dark:bg-[#193833] dark:text-[#E3FAF2]",
        mint:
          "border-transparent bg-[#E3FAF2] text-[#123F3A] dark:bg-[#193833] dark:text-[#E3FAF2]",
        success:
          "border-emerald-200 bg-emerald-50 text-[#2EAD4B] dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300",
        warning:
          "border-[#B86700]/30 bg-[#FFF7D6] text-[#B86700] dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-300",
        destructive:
          "border-[#DC2626]/30 bg-[#FEF2F2] text-[#DC2626] dark:border-red-800/40 dark:bg-red-950/40 dark:text-red-300",
        outline:
          "border-[#E1DCD3] text-[#1D1D1F] dark:border-white/10 dark:text-[#EEF4EF]",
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
