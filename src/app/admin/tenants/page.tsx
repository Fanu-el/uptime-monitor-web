"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowUpRight, Building2, Pause, Play, Plus, Users } from "lucide-react";
import { api } from "@/lib/api";
import { PlatformHeader, WorkspaceGate } from "@/components/workspace/workspace-chrome";
import { Button } from "@/components/ui/button";

const tenantSchema = z.object({
  name: z.string().trim().min(2, "Enter an organization name"),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(12, "Use at least 12 characters"),
});
type TenantInput = z.infer<typeof tenantSchema>;

export default function TenantAdminPage() {
  const client = useQueryClient();
  const session = useQuery({ queryKey: ["session"], queryFn: api.session, retry: false });
  const isSuperAdmin = session.data?.user?.role === "super_admin";
  const tenants = useQuery({ queryKey: ["admin-tenants"], queryFn: api.tenants, enabled: isSuperAdmin });
  const monitors = useQuery({ queryKey: ["admin-monitors"], queryFn: api.adminMonitors, enabled: isSuperAdmin });
  const form = useForm<TenantInput>({ resolver: zodResolver(tenantSchema), defaultValues: { name: "", slug: "", email: "", password: "" } });
  const create = useMutation({
    mutationFn: api.createTenant,
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["admin-tenants"] });
      client.invalidateQueries({ queryKey: ["admin-monitors"] });
      form.reset();
    },
  });
  const change = useMutation({
    mutationFn: ({ id, status }: { id: number; status: "active" | "suspended" }) => api.setTenantStatus(id, status),
    onSuccess: () => client.invalidateQueries({ queryKey: ["admin-tenants"] }),
  });
  const tenantList = tenants.data ?? [];
  const activeCount = tenantList.filter((tenant) => tenant.status === "active").length;
  const fleetCount = monitors.data?.length ?? 0;

  return (
    <WorkspaceGate>
      <main className="admin-shell">
        <PlatformHeader />
        <section className="admin-content platform-dashboard">
          <div className="date-line"><span>PLATFORM</span><i>/</i><span>ORGANIZATIONS</span></div>
          <div className="platform-heading">
            <div><h1>Tenant management</h1><p className="admin-lead">Create customer workspaces and manage platform access.</p></div>
            <a className="platform-manage-link" href="#register-tenant"><Plus size={15}/> Register tenant</a>
          </div>
          <div className="platform-kpis platform-kpis-three">
            <article><span className="kpi-icon teal"><Building2 size={18}/></span><div><small>All organizations</small><strong>{tenants.isLoading ? "—" : tenantList.length}</strong><span>Registered workspaces</span></div></article>
            <article><span className="kpi-icon green"><Users size={18}/></span><div><small>Active organizations</small><strong>{tenants.isLoading ? "—" : activeCount}</strong><span>Can sign in and run checks</span></div></article>
            <article><span className="kpi-icon blue"><Building2 size={18}/></span><div><small>Monitored services</small><strong>{monitors.isLoading ? "—" : fleetCount}</strong><span>Across all workspaces</span></div></article>
          </div>
          <div className="tenant-grid">
            <section className="platform-panel" id="register-tenant">
              <div className="platform-section-heading"><div><h2>Register a tenant</h2><p>Create an active workspace with its first administrator.</p></div><span className="tenant-form-mark"><Plus size={16}/></span></div>
              <form className="admin-form" onSubmit={form.handleSubmit((value) => create.mutate(value))}>
                <label>Organization name<input placeholder="Acme Inc." {...form.register("name")}/>{form.formState.errors.name && <small>{form.formState.errors.name.message}</small>}</label>
                <label>Status page slug<div className="slug-field"><span>echo.app/status/</span><input placeholder="acme" {...form.register("slug")}/></div>{form.formState.errors.slug && <small>{form.formState.errors.slug.message}</small>}</label>
                <div className="tenant-form-divider"><span>FIRST ADMINISTRATOR</span></div>
                <label>Admin email<input type="email" autoComplete="off" placeholder="admin@acme.com" {...form.register("email")}/>{form.formState.errors.email && <small>{form.formState.errors.email.message}</small>}</label>
                <label>Temporary password<input type="password" autoComplete="new-password" placeholder="At least 12 characters" {...form.register("password")}/>{form.formState.errors.password && <small>{form.formState.errors.password.message}</small>}</label>
                {create.isError && <p className="admin-error">{(create.error as Error).message}</p>}
                {create.isSuccess && <p className="settings-success">Tenant workspace created and activated.</p>}
                <Button disabled={create.isPending}><Plus size={15}/>{create.isPending ? "Creating workspace…" : "Create tenant workspace"}</Button>
                <small className="tenant-form-note">Credentials are set here and should be shared with the administrator securely.</small>
              </form>
            </section>
            <section className="platform-panel">
              <div className="platform-section-heading"><div><h2>Organizations</h2><p>Access state and service volume for each workspace.</p></div><span className="directory-count">{tenantList.length}</span></div>
              {tenants.isError ? <div className="platform-empty">Couldn’t load tenant data.</div> : tenants.isLoading ? <div className="platform-empty">Loading organizations…</div> : tenantList.length ? (
                <div className="tenant-directory">
                  {tenantList.map((tenant) => (
                    <article key={tenant.id}>
                      <span className="tenant-avatar">{tenant.name.slice(0, 1).toUpperCase()}</span>
                      <div className="tenant-directory-info"><strong>{tenant.name}</strong><span>/{tenant.slug} · {tenant.monitor_count} {tenant.monitor_count === 1 ? "service" : "services"}</span><a href={`/status/${tenant.slug}`} target="_blank" rel="noreferrer">Public status page <ArrowUpRight size={12}/></a></div>
                      <span className={`tenant-status-pill ${tenant.status}`}><i/>{tenant.status}</span>
                      <button className="tenant-toggle" onClick={() => change.mutate({ id: tenant.id, status: tenant.status === "active" ? "suspended" : "active" })} title={tenant.status === "active" ? "Suspend workspace" : "Activate workspace"} aria-label={tenant.status === "active" ? `Suspend ${tenant.name}` : `Activate ${tenant.name}`}>{tenant.status === "active" ? <Pause size={15}/> : <Play size={15}/>}</button>
                    </article>
                  ))}
                </div>
              ) : <div className="platform-empty"><Building2 size={21}/><strong>No tenants yet</strong><span>Register the first organization to get started.</span></div>}
              {change.isError && <p className="admin-error">Could not update tenant status. Try again.</p>}
            </section>
          </div>
        </section>
      </main>
    </WorkspaceGate>
  );
}
