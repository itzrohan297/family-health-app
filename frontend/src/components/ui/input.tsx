import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-lg border border-[#E1DCD3] bg-white px-3.5 py-2 text-sm text-[#1D1D1F] placeholder:text-[#64666A]/60 transition-all",
          "focus:border-[#006241] focus:outline-none focus:ring-2 focus:ring-[#006241]/20",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "dark:border-white/10 dark:bg-[#16332E] dark:text-[#EEF4EF] dark:placeholder:text-[#8FA69F]/50 dark:focus:border-[#38A394] dark:focus:ring-[#38A394]/30",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
