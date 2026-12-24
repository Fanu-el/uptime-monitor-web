import type { ElementType, HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
type Variant =
  | "display"
  | "title"
  | "heading"
  | "subheading"
  | "body"
  | "body-sm"
  | "label"
  | "caption"
  | "overline";
type AppTextProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  variant?: Variant;
  tone?: "default" | "muted" | "subtle" | "success" | "danger" | "brand";
  weight?: "regular" | "medium" | "semibold" | "bold";
};
const styles: Record<Variant, string> = {
  display: "text-display leading-echo-tight tracking-echo-tight",
  title: "text-title leading-echo-tight tracking-echo-tight",
  heading: "text-heading leading-echo-normal",
  subheading: "text-subheading leading-echo-normal",
  body: "text-body leading-echo-normal",
  "body-sm": "text-body-sm leading-echo-normal",
  label: "text-label leading-echo-normal",
  caption: "text-caption leading-echo-normal",
  overline: "text-overline leading-echo-normal tracking-echo-wide uppercase",
};
const tones = {
  default: "text-text-primary",
  muted: "text-text-muted",
  subtle: "text-text-subtle",
  success: "text-healthy",
  danger: "text-danger",
  brand: "text-brand",
};
const weights = {
  regular: "font-echo-regular",
  medium: "font-echo-medium",
  semibold: "font-echo-semibold",
  bold: "font-echo-bold",
};
export function AppText({
  as: Tag = "p",
  variant = "body",
  tone = "default",
  weight = "regular",
  className,
  ...props
}: AppTextProps) {
  return (
    <Tag
      className={cn(styles[variant], tones[tone], weights[weight], className)}
      {...props}
    />
  );
}
