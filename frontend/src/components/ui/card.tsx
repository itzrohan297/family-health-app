import * as React from "react";
import { cn } from "@/lib/utils";

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { variant?: "default" | "elevated" | "flat" | "sanctuary"; size?: "default" | "compact" | "large" }
>(({ className, variant = "default", size = "default", ...props }, ref) => {
  const variantStyles = {
    default: "bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 shadow-card hover:shadow-card-hover",
    elevated: "bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 shadow-card-elevated",
    flat: "bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10",
    sanctuary: "bg-white/90 dark:bg-[#16332E]/90 backdrop-blur-md border border-[#E1DCD3]/80 dark:border-white/10 shadow-card",
  };

  const sizeRadius = {
    compact: "rounded-xl",
    default: "rounded-2xl",
    large: "rounded-2xl",
  };

  return (
    <div
      ref={ref}
      className={cn(
        sizeRadius[size],
        "text-[#1D1D1F] dark:text-[#EEF4EF] transition-all duration-200",
        variantStyles[variant],
        className
      )}
      {...props}
    />
  );
});
Card.displayName = "Card";

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5 p-5 md:p-6", className)}
    {...props}
  />
));
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn(
      "font-semibold text-lg md:text-xl tracking-tight text-[#123F3A] dark:text-[#EEF4EF] leading-none",
      className
    )}
    {...props}
  />
));
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("text-xs md:text-sm text-[#697873] dark:text-[#8FA69F] leading-relaxed", className)}
    {...props}
  />
));
CardDescription.displayName = "CardDescription";

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-5 md:p-6 pt-0", className)} {...props} />
));
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center p-5 md:p-6 pt-0 border-t border-[#E3EAE5]/60 dark:border-white/5", className)}
    {...props}
  />
));
CardFooter.displayName = "CardFooter";

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
