"use client";

import { useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Pause, Play, UserPlus, Users } from "lucide-react";
import { api } from "@/lib/api";
import { WorkspacePage } from "@/components/workspace/workspace-chrome";
import { Button } from "@/components/ui/button";

const schema=z.object({name:z.string().trim().min(2,"Enter a name"),email:z.string().email("Enter a valid email"),password:z.string().min(12,"Use at least 12 characters"),telegram_chat_id:z.string().trim().regex(/^[0-9]{1,18}$/,"Enter a positive numeric Telegram user ID")});
type Values=z.infer<typeof schema>;

export default function TeamPage(){
  const client=useQueryClient();
  const users=useQuery({queryKey:["tenant-users"],queryFn:api.tenantUsers});
  const form=useForm<Values>({resolver:zodResolver(schema),defaultValues:{name:"",email:"",password:"",telegram_chat_id:""}});
  const add=useMutation({mutationFn:api.addTenantUser,onSuccess:()=>{client.invalidateQueries({queryKey:["tenant-users"]});form.reset();}});
  const status=useMutation({mutationFn:({id,active}:{id:number;active:boolean})=>api.setTenantUserActive(id,active),onSuccess:()=>client.invalidateQueries({queryKey:["tenant-users"]})});
  const members=users.data??[];
  return <WorkspacePage><div className="page-heading"><div><div className="date-line"><span>WORKSPACE</span><i>/</i><span>ACCESS</span></div><h1>Team and access</h1><p>Create members, manage activation, and control who receives Telegram alerts.</p></div></div>
    <div className="team-layout"><aside className="team-intro"><span className="team-icon"><Users size={18}/></span><span className="eyebrow">TEAM CONTROL</span><h2>{members.length} workspace member{members.length===1?"":"s"}</h2><p>Members authenticate with Echo before using the tenant bot. Only active accounts receive alerts.</p></aside><section className="team-panel"><div className="team-panel-heading"><span className="team-icon"><UserPlus size={18}/></span><div><h2>Add a teammate</h2><p>Create a tenant member account. They’ll authenticate through Echo before using the bot.</p></div></div>
      <form className="admin-form" onSubmit={form.handleSubmit(v=>add.mutate(v))}><label>Full name<input placeholder="Jordan Lee" {...form.register("name")}/>{form.formState.errors.name&&<small>{form.formState.errors.name.message}</small>}</label><label>Email address<input type="email" autoComplete="off" placeholder="jordan@company.com" {...form.register("email")}/>{form.formState.errors.email&&<small>{form.formState.errors.email.message}</small>}</label><label>Temporary password<input type="password" autoComplete="new-password" placeholder="At least 12 characters" {...form.register("password")}/>{form.formState.errors.password&&<small>{form.formState.errors.password.message}</small>}</label><label>Telegram user ID<input inputMode="numeric" autoComplete="off" placeholder="e.g. 123456789" {...form.register("telegram_chat_id")}/>{form.formState.errors.telegram_chat_id&&<small>{form.formState.errors.telegram_chat_id.message}</small>}<span className="field-hint">They can get it by sending /start to your Echo bot.</span></label>{add.isError&&<p className="admin-error">{(add.error as Error).message}</p>}{add.isSuccess&&<p className="settings-success">Account created. Share the sign-in details securely.</p>}<Button disabled={add.isPending}><UserPlus size={15}/>{add.isPending?"Adding teammate…":"Add teammate"}</Button><div className="team-secure-note"><KeyRound size={14}/> Alerts go to active team members with a Telegram ID. Bot commands remain linked to their Echo account.</div></form>
    </section><section className="team-panel"><div className="team-panel-heading"><span className="team-icon"><Users size={18}/></span><div><h2>Workspace directory</h2><p>Account state and Telegram delivery identity.</p></div></div>
      {users.isLoading?<div className="platform-empty">Loading team…</div>:users.isError?<div className="inline-error" role="alert">Couldn&apos;t load the workspace directory: {(users.error as Error).message}</div>:members.length?<div className="team-directory">{members.map(user=>{
        const initials=(user.name||user.email).split(/[\s@._-]+/).filter(Boolean).slice(0,2).map(part=>part[0].toUpperCase()).join("");
        return <article className="team-member" key={user.id}>
          <div className="team-member-head">
            <span className="team-user-avatar">{initials}</span>
            <div className="team-user-info"><strong>{user.name||user.email}</strong><span>{user.email}</span></div>
            <span className={`tenant-status-pill ${user.active?"active":"suspended"}`}><i/>{user.active?"Active":"Paused"}</span>
          </div>
          <div className="team-member-meta">
            <span><small>Access</small><b className={`team-role ${user.role}`}>{user.role==="tenant_admin"?"Administrator":"Member"}</b></span>
            <span><small>Telegram</small><b>{user.telegram_chat_id||"Not connected"}</b></span>
          </div>
          {user.role==="tenant_member"&&<button className="team-member-action" onClick={()=>status.mutate({id:user.id,active:!user.active})} aria-label={`${user.active?"Pause":"Restore"} ${user.name}`}>
            {user.active?<Pause size={14}/>:<Play size={14}/>}
            {user.active?"Pause access":"Restore access"}
          </button>}
        </article>;
      })}</div>:<div className="platform-empty"><Users size={21}/><strong>No team members yet</strong><span>Add a teammate to give them bot access.</span></div>}
      {status.isError&&<p className="admin-error">Could not update this account.</p>}
    </section></div>
  </WorkspacePage>;
}
