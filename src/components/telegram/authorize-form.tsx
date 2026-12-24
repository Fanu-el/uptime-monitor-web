"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2,LockKeyhole,Send } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

const schema=z.object({email:z.string().email("Enter your tenant account email"),password:z.string().min(1,"Enter your password")});
type Values=z.infer<typeof schema>;

export function TelegramAuthorizeForm({code}:{code:string}){
 const client=useQueryClient();const [linked,setLinked]=useState(false);
 const session=useQuery({queryKey:["session"],queryFn:api.session,retry:false});
 const form=useForm<Values>({resolver:zodResolver(schema),defaultValues:{email:"",password:""}});
 const link=useMutation({mutationFn:()=>api.authorizeTelegram(code),onSuccess:()=>setLinked(true)});
 const signIn=useMutation({mutationFn:async(v:Values)=>{await api.login(v.email,v.password);return api.authorizeTelegram(code)},onSuccess:()=>{setLinked(true);client.invalidateQueries({queryKey:["session"]})}});
 const error=link.error??signIn.error;
 return <main className="telegram-auth-page"><section className="telegram-auth-card"><Link className="wordmark" href="/"><span className="brand-glyph">e</span> echo</Link>
   {linked?<div className="telegram-auth-result"><span><CheckCircle2 size={22}/></span><h1>Connection established</h1><p>This Echo account is now linked to the tenant bot for 30 days.</p><div className="bot-command-list"><b>Available commands</b><code>/status</code><code>/monitors</code></div><a href="https://t.me/" target="_blank" rel="noreferrer">Continue in Telegram</a></div>:<>
    <div className="telegram-auth-icon"><Send size={20}/></div><span className="eyebrow">SECURE BOT LINK</span><h1>Authorize Telegram access</h1><p>Sign in to your tenant workspace to connect this Telegram identity. Echo validates the account before creating the session.</p>
    {session.data?.authenticated?<div className="telegram-auth-account"><span>Signed in as</span><strong>{session.data.user?.email}</strong><Button onClick={()=>link.mutate()} disabled={link.isPending}>{link.isPending?"Linking account…":"Link this account"}</Button></div>:<form className="telegram-auth-form" onSubmit={form.handleSubmit(v=>signIn.mutate(v))}><label>Email address<input type="email" autoComplete="username" {...form.register("email")}/>{form.formState.errors.email&&<small>{form.formState.errors.email.message}</small>}</label><label>Password<input type="password" autoComplete="current-password" {...form.register("password")}/>{form.formState.errors.password&&<small>{form.formState.errors.password.message}</small>}</label><Button disabled={signIn.isPending}>{signIn.isPending?"Signing in and linking…":"Sign in and connect Telegram"}</Button></form>}
    {error&&<p className="admin-error telegram-auth-error">{(error as Error).message}</p>}
    <div className="telegram-auth-security"><LockKeyhole size={14}/><span>Your password is submitted only through Echo. The Telegram session expires after 30 days.</span></div>
   </>}
  </section></main>;
}
