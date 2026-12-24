import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
export function Input({
  className,
  ...p
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-xl border border-[#d9d6cc] bg-white px-3 text-sm text-[#263247] outline-none transition placeholder:text-[#7a8291] focus:border-[#315cff] focus:ring-4 focus:ring-[#315cff]/10",
        className,
      )}
      {...p}
    />
  );
}
