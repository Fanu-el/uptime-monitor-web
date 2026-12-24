"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowUpRight, Bell, CheckCircle2, LockKeyhole, Send } from "lucide-react";
import { api } from "@/lib/api";
import { WorkspacePage } from "@/components/workspace/workspace-chrome";
import { Button } from "@/components/ui/button";

const schema=z.object({bot_token:z.string().min(1,"Enter your Telegram bot token")});
type Values=z.infer<typeof schema>;

export default function SettingsPage(){
  const client=useQueryClient();const [editing,setEditing]=useState(false);
  const status=useQuery({queryKey:["telegram"],queryFn:api.telegram});
  const form=useForm<Values>({resolver:zodResolver(schema),defaultValues:{bot_token:""}});
  const connect=useMutation({mutationFn:api.connectTelegram,onSuccess:()=>{setEditing(false);form.reset();client.invalidateQueries({queryKey:["telegram"]});}});
  return <WorkspacePage><div className="page-heading"><div><div className="date-line"><span>WORKSPACE</span><i>/</i><span>INTEGRATIONS</span></div><h1>Notification control</h1><p>Connect the tenant bot that delivers outage alerts and read-only status commands.</p></div></div>
    <section className="settings-layout"><aside className="settings-intro"><span className="settings-icon"><Bell size={19}/></span><span className="eyebrow">TELEGRAM</span><h2>Alert delivery</h2><p>One bot per tenant keeps alerts, account linking, and command access isolated to your workspace.</p></aside><div className="settings-panel" id="telegram">
      <div className="settings-heading"><span className="settings-icon"><Send size={19}/></span><div><h2>Telegram bot connection</h2><p>Monitor alerts and read-only status commands for this tenant.</p></div></div>
      {status.isLoading?<div className="list-placeholder">Checking Telegram connection…</div>:status.isError?<div className="inline-error" role="alert">Couldn&apos;t load Telegram settings: {(status.error as Error).message}</div>:status.data?.configured&&!editing?<div className="telegram-connected"><div className="connected-symbol"><CheckCircle2 size={18}/></div><div><strong>@{status.data.bot_username} is connected</strong><span>Users can authenticate, then use /status and /monitors. Linked access expires after 30 days.</span></div><button className="settings-secondary-button" onClick={()=>setEditing(true)}>Change bot</button></div>:<div className="telegram-setup">
        {status.data?.configured&&<div className="settings-replace-note">Changing the bot signs out existing Telegram sessions. Users will need to link again.</div>}
        <div className="settings-help"><strong>Connect a bot for this tenant</strong><span>Create a dedicated bot with <a href="https://t.me/BotFather" target="_blank" rel="noreferrer">@BotFather <ArrowUpRight size={12}/></a>. Echo will poll this bot for commands; it cannot have a webhook or another polling service.</span></div>
        <form className="settings-form" onSubmit={form.handleSubmit(v=>connect.mutate(v.bot_token))}><label>Bot API token<input type="password" autoComplete="new-password" placeholder="Paste the token from BotFather" {...form.register("bot_token")}/>{form.formState.errors.bot_token&&<small>{form.formState.errors.bot_token.message}</small>}</label>{connect.isError&&<p className="admin-error">{(connect.error as Error).message}</p>}{connect.isSuccess&&<p className="settings-success"><CheckCircle2 size={15}/> @{connect.data.bot_username} connected</p>}<Button disabled={connect.isPending}>{connect.isPending?"Validating bot…":"Connect Telegram bot"}<ArrowUpRight size={15}/></Button></form>
        <div className="settings-security-note"><LockKeyhole size={14}/><span>Tokens are encrypted at rest. Echo never asks users to send passwords in Telegram; account linking happens through the Echo sign-in page.</span></div>{status.data?.configured&&<button className="settings-text-button" onClick={()=>setEditing(false)}>Cancel</button>}
      </div>}
    </div></section>
  </WorkspacePage>;
}
