import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
const styles = cva(
  "button",
  {
    variants: {
      variant: {
        primary:
          "primary",
        secondary:
          "secondary",
        ghost: "secondary",
        danger: "danger",
        subtle: "secondary",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4",
        lg: "h-11 px-5",
        icon: "size-9",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);
export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof styles> {}
export function Button({ variant, size, className, ...props }: ButtonProps) {
  return (
    <button className={cn(styles({ variant, size }), className)} {...props} />
  );
}
