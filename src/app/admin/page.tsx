"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Activity, ArrowRight, Building2, CircleAlert, CircleCheck, PauseCircle, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { PlatformHeader, WorkspaceGate } from "@/components/workspace/workspace-chrome";

export default function PlatformDashboard() {
  const session = useQuery({ queryKey: ["session"], queryFn: api.session, retry: false });
  const isSuperAdmin = session.data?.user?.role === "super_admin";
  const tenants = useQuery({ queryKey: ["admin-tenants"], queryFn: api.tenants, refetchInterval: 30_000, enabled: isSuperAdmin });
  const monitors = useQuery({ queryKey: ["admin-monitors"], queryFn: api.adminMonitors, refetchInterval: 15_000, enabled: isSuperAdmin });
  const tenantsList = tenants.data ?? [];
  const fleet = monitors.data ?? [];
  const down = fleet.filter((monitor) => monitor.status === "down" && !monitor.paused);
  const paused = fleet.filter((monitor) => monitor.paused);
  const up = fleet.filter((monitor) => monitor.status === "up" && !monitor.paused);
  const activeTenants = tenantsList.filter((tenant) => tenant.status === "active").length;
  const enabledCount = up.length + down.length;
  const uptime = enabledCount ? Math.round((up.length / enabledCount) * 100) : null;

  return <WorkspaceGate><main className="admin-shell"><PlatformHeader/><section className="admin-content platform-dashboard">
    <div className="date-line"><span>PLATFORM</span><i>/</i><span>OVERVIEW</span></div>
    <div className="platform-heading"><div><h1>Platform overview</h1><p className="admin-lead">A live view of tenant activity and monitored services across Echo.</p></div><Link className="platform-manage-link" href="/admin/tenants">Manage tenants <ArrowRight size={15}/></Link></div>
    {(tenants.isError || monitors.isError) && <div className="platform-error">Platform data could not be loaded. Check that the API is running and your session is valid.</div>}
    <div className="platform-kpis">
      <article><span className="kpi-icon teal"><Building2 size={18}/></span><div><small>Tenant organizations</small><strong>{tenants.isLoading ? "—" : tenantsList.length}</strong><span>{activeTenants} active</span></div></article>
      <article><span className="kpi-icon blue"><Activity size={18}/></span><div><small>Monitored services</small><strong>{monitors.isLoading ? "—" : fleet.length}</strong><span>{paused.length} paused</span></div></article>
      <article><span className={`kpi-icon ${down.length ? "red" : "green"}`}>{down.length ? <CircleAlert size={18}/> : <CircleCheck size={18}/>}</span><div><small>Services needing attention</small><strong>{monitors.isLoading ? "—" : down.length}</strong><span>{down.length ? "Down across active tenants" : "No active outages"}</span></div></article>
      <article><span className="kpi-icon violet"><ShieldCheck size={18}/></span><div><small>Fleet availability</small><strong>{monitors.isLoading ? "—" : uptime === null ? "—" : `${uptime}%`}</strong><span>Current service state</span></div></article>
    </div>
    <div className="platform-grid">
      <section className="platform-panel"><div className="platform-section-heading"><div><h2>Global service health</h2><p>Read-only status across tenant monitors.</p></div><span className="page-heading-meta"><i/> Live</span></div>
        {monitors.isLoading ? <p className="platform-empty">Loading service fleet…</p> : fleet.length ? <div className="fleet-list">{fleet.slice(0,10).map((monitor) => <article key={monitor.id}><span className={`fleet-state ${monitor.paused ? "paused" : monitor.status}`}><i/></span><div className="fleet-name"><strong>{monitor.name}</strong><span>{monitor.tenant_name} · {monitor.url}</span></div><span className={`fleet-label ${monitor.paused ? "paused" : monitor.status}`}>{monitor.paused ? "Paused" : monitor.status}</span></article>)}</div> : <div className="platform-empty"><Activity size={20}/><strong>No monitors yet</strong><span>Service health will appear here when tenants add monitors.</span></div>}
        {fleet.length > 10 && <p className="fleet-footnote">Showing 10 of {fleet.length} services</p>}
      </section>
      <section className="platform-panel"><div className="platform-section-heading"><div><h2>Tenant activity</h2><p>Account state and monitor volume.</p></div><Link href="/admin/tenants" aria-label="View all tenants"><ArrowRight size={16}/></Link></div>
        {tenants.isLoading ? <p className="platform-empty">Loading tenants…</p> : tenantsList.length ? <div className="tenant-list">{tenantsList.slice(0,6).map((tenant) => <article key={tenant.id}><span className="tenant-avatar">{tenant.name.slice(0,1).toUpperCase()}</span><div><strong>{tenant.name}</strong><span>{tenant.monitor_count} monitored {tenant.monitor_count === 1 ? "service" : "services"}</span></div><span className={`tenant-status ${tenant.status}`}>{tenant.status}</span></article>)}</div> : <div className="platform-empty"><Building2 size={20}/><strong>No tenants registered</strong><span>Create a tenant workspace to begin.</span></div>}
        <Link className="tenant-summary-action" href="/admin/tenants">Open tenant management <ArrowRight size={14}/></Link>
      </section>
    </div>
    <div className="platform-note"><PauseCircle size={15}/> Platform view is read-only. Tenants retain control of their monitors and notification settings.</div>
  </section></main></WorkspaceGate>;
}
