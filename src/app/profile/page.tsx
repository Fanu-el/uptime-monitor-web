"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, ContactRound, KeyRound, Send } from "lucide-react";
import { api } from "@/lib/api";
import { WorkspacePage } from "@/components/workspace/workspace-chrome";
import { Button } from "@/components/ui/button";

const schema = z.object({ telegram_chat_id: z.string().trim().refine(v => v === "" || /^[0-9]{1,18}$/.test(v), "Enter a positive numeric Telegram user ID") });
type Values = z.infer<typeof schema>;
const passwordSchema = z.object({
  current_password: z.string().min(1, "Enter your current password"),
  new_password: z.string().min(12, "Use at least 12 characters"),
  confirm_password: z.string(),
}).refine(value => value.new_password === value.confirm_password, {
  path: ["confirm_password"],
  message: "Passwords do not match",
}).refine(value => value.current_password !== value.new_password, {
  path: ["new_password"],
  message: "Choose a different password",
});
type PasswordValues = z.infer<typeof passwordSchema>;

export default function ProfilePage() {
  const client = useQueryClient();
  const profile = useQuery({ queryKey: ["profile"], queryFn: api.profile });
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { telegram_chat_id: "" } });
  useEffect(() => { if (profile.data) form.reset(profile.data); }, [profile.data, form]);
  const save = useMutation({ mutationFn: api.updateProfile, onSuccess: value => { client.setQueryData(["profile"], value); form.reset(value); } });
  const passwordForm = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema), defaultValues: { current_password: "", new_password: "", confirm_password: "" } });
  const changePassword = useMutation({
    mutationFn: (value: PasswordValues) => api.updatePassword(value.current_password, value.new_password),
    onSuccess: () => passwordForm.reset(),
  });
  return <WorkspacePage><div className="page-heading"><div><div className="date-line"><span>ACCOUNT</span><i>/</i><span>PERSONAL ALERTS</span></div><h1>Profile and alerts</h1><p>Control the Telegram identity used for your personal monitor notifications.</p></div></div>
    <section className="profile-layout"><aside className="profile-intro"><span className="team-icon"><ContactRound size={18}/></span><span className="eyebrow">ACCOUNT SECURITY</span><h2>Your sign-in and alerts</h2><p>Update your password and choose the Telegram identity that receives your personal monitor notices.</p></aside><div className="profile-panels"><section className="profile-panel"><div className="team-panel-heading"><span className="team-icon"><KeyRound size={18}/></span><div><h2>Change password</h2><p>Replace the temporary password supplied by your platform administrator.</p></div></div>
      <form className="admin-form" onSubmit={passwordForm.handleSubmit(value => changePassword.mutate(value))}>
        <label>Current password<input type="password" autoComplete="current-password" {...passwordForm.register("current_password")}/>{passwordForm.formState.errors.current_password&&<small>{passwordForm.formState.errors.current_password.message}</small>}</label>
        <label>New password<input type="password" autoComplete="new-password" {...passwordForm.register("new_password")}/>{passwordForm.formState.errors.new_password&&<small>{passwordForm.formState.errors.new_password.message}</small>}<span className="field-hint">Use at least 12 characters.</span></label>
        <label>Confirm new password<input type="password" autoComplete="new-password" {...passwordForm.register("confirm_password")}/>{passwordForm.formState.errors.confirm_password&&<small>{passwordForm.formState.errors.confirm_password.message}</small>}</label>
        {changePassword.isError&&<p className="admin-error">{(changePassword.error as Error).message}</p>}
        {changePassword.isSuccess&&<p className="settings-success"><CheckCircle2 size={15}/> Password updated. Your next sign-in will use the new password.</p>}
        <Button disabled={changePassword.isPending}><KeyRound size={15}/>{changePassword.isPending?"Updating…":"Update password"}</Button>
      </form>
    </section><section className="profile-panel"><div className="team-panel-heading"><span className="team-icon"><Send size={18}/></span><div><h2>Telegram alerts</h2><p>Alerts for monitor outages and recoveries go to this Telegram account.</p></div></div>
      {profile.isError&&<p className="admin-error" role="alert">Couldn&apos;t load your profile: {(profile.error as Error).message}</p>}
      {profile.isLoading?<div className="list-placeholder">Loading profile…</div>:<form className="admin-form" onSubmit={form.handleSubmit(value => save.mutate(value.telegram_chat_id))}><label>Your Telegram user ID<input inputMode="numeric" autoComplete="off" placeholder="e.g. 123456789" {...form.register("telegram_chat_id")}/>{form.formState.errors.telegram_chat_id&&<small>{form.formState.errors.telegram_chat_id.message}</small>}<span className="field-hint">Send /start to your tenant’s Echo bot. It will reply with your ID.</span></label>{save.isError&&<p className="admin-error" role="alert">{(save.error as Error).message}</p>}{save.isSuccess&&<p className="settings-success"><CheckCircle2 size={15}/> Profile updated. Your Telegram ID will receive tenant alerts.</p>}<Button disabled={save.isPending}><Send size={15}/>{save.isPending?"Saving…":"Save Telegram ID"}</Button></form>}
      <p className="profile-alert-note">Tenant alerts are sent to the active admin and teammate Telegram IDs configured in their profiles or Team access.</p>
    </section></div></section>
  </WorkspacePage>;
}
