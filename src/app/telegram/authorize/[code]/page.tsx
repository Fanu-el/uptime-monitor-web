import type { Metadata } from "next";
import { TelegramAuthorizeForm } from "@/components/telegram/authorize-form";

export const instant = false;
export const metadata: Metadata = { title: "Connect Telegram · Echo", referrer: "no-referrer" };

export default async function TelegramAuthorizePage({params}:{params:Promise<{code:string}>}){
  const {code}=await params;
  return <TelegramAuthorizeForm code={code}/>;
}
