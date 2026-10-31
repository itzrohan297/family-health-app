import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap transition-all duration-150 outline-none select-none active:scale-95 disabled:pointer-events-none disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-[#006241] focus-visible:ring-offset-2 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-[#006241] text-white hover:bg-[#004e34] shadow-sm hover:shadow dark:bg-[#38A394] dark:text-[#0D1C1A]",
        teal:
          "bg-[#237C70] text-white hover:bg-[#1d6b61] shadow-sm hover:shadow dark:bg-[#38A394] dark:text-[#0D1C1A]",
        forest:
          "bg-[#123F3A] text-white hover:bg-[#0c2e2a] shadow-sm hover:shadow dark:bg-[#E3FAF2] dark:text-[#123F3A]",
        mint:
          "bg-[#E3FAF2] text-[#123F3A] hover:bg-[#cbe8dc] dark:bg-[#193833] dark:text-[#E3FAF2]",
        secondary:
          "bg-[#EEF4EF] text-[#123F3A] hover:bg-[#e1eae3] dark:bg-[#193833] dark:text-[#E3FAF2]",
        outline:
          "border border-[#E1DCD3] bg-white text-[#1D1D1F] hover:bg-[#F6F5F4] hover:text-[#123F3A] dark:border-white/10 dark:bg-[#16332E] dark:text-[#EEF4EF] dark:hover:bg-[#193833]",
        ghost:
          "text-[#1D1D1F] hover:bg-[#EEF4EF] hover:text-[#123F3A] dark:text-[#EEF4EF] dark:hover:bg-[#193833]",
        destructive:
          "bg-[#DC2626] text-white hover:bg-[#b91c1c] shadow-sm hover:shadow dark:bg-[#EF4444]",
        destructiveOutline:
          "border border-red-200 bg-red-50/50 text-[#DC2626] hover:bg-red-100/60 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-400",
        link:
          "text-[#006241] underline-offset-4 hover:underline p-0 h-auto dark:text-[#38A394]",
      },
      size: {
        default: "h-10 px-4 py-2 text-sm gap-2",
        sm: "h-8 px-3 text-xs gap-1.5",
        lg: "h-12 px-6 text-base gap-2.5 font-semibold",
        pill: "h-11 px-6 text-sm font-semibold gap-2",
        icon: "size-10 p-0",
        "icon-sm": "size-8 p-0 text-xs",
        "icon-lg": "size-12 p-0",
      },
      shape: {
        default: "rounded-xl",
        pill: "rounded-full",
        square: "rounded-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      shape: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, shape, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, shape, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
