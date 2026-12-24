import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
export function Badge({ className, ...p }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-[#d9d6cc] px-2.5 py-1 text-xs font-medium text-[#4f554f]",
        className,
      )}
      {...p}
    />
  );
}
