import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
export function Card({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return (
    <section
      className={cn(
        "rounded-[18px] border border-[#d9d6cc] bg-[#fbfaf5]",
        className,
      )}
      {...p}
    />
  );
}
export function CardHeader({
  className,
  ...p
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 px-5 pt-5",
        className,
      )}
      {...p}
    />
  );
}
export function CardBody({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-5 pb-5", className)} {...p} />;
}
