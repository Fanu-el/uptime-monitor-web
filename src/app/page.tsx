"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useMutation, useQueries, useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Activity, ArrowRight, Check, Clock3, Siren, ShieldCheck } from "lucide-react";
import { api, APIError, type Monitor } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { WorkspaceHeader } from "@/components/workspace/workspace-chrome";

type CheckPoint = { id:number; response_time_ms:number; success:boolean; created_at:string };
type Incident = { id:number; monitor_id:number; started_at:string; resolved_at:string|null; summary:string };

export default function Home() {
  const [chartMonitorId, setChartMonitorId] = useState<number | null>(null);
  const router = useRouter();
  const client = useQueryClient();
  const session = useQuery({ queryKey:["session"], queryFn:api.session, retry:false });
  const monitors = useQuery({
    queryKey:["monitors"],
    queryFn:api.monitors,
    enabled:session.data?.authenticated === true && (session.data.user?.role==="tenant_admin" || session.data.user?.role==="tenant_member"),
    refetchInterval:15_000,
  });
  const loginForm = useForm<{email:string;password:string}>();
  const login = useMutation({
    mutationFn:(value:{email:string;password:string})=>api.login(value.email,value.password),
    onSuccess:()=>client.invalidateQueries({queryKey:["session"]}),
  });
  useEffect(()=>{ if(session.data?.user?.role==="super_admin") router.replace("/admin"); },[router,session.data?.user?.role]);

  const items = monitors.data ?? [];
  const checkQueries = useQueries({ queries:items.map(m=>({queryKey:["checks",m.id],queryFn:()=>api.checks(m.id),refetchInterval:30_000})) }) as UseQueryResult<CheckPoint[]>[];
  const incidentQueries = useQueries({ queries:items.map(m=>({queryKey:["incidents",m.id],queryFn:()=>api.incidents(m.id) as Promise<Incident[]>})) }) as UseQueryResult<Incident[]>[];
  const chartMonitor = items.find(m=>m.id===chartMonitorId) ?? items[0] ?? null;
  const chartMonitorIndex = chartMonitor ? items.findIndex(m=>m.id===chartMonitor.id) : -1;
  const checks = chartMonitorIndex < 0 ? [] : (checkQueries[chartMonitorIndex]?.data ?? []).sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at)).slice(-36);
  const incidents = incidentQueries.flatMap((q,index)=>(q.data ?? []).map(incident=>({...incident,monitor:items[index]})))
    .filter((event):event is Incident & {monitor:Monitor}=>!!event.monitor)
    .sort((a,b)=>Date.parse(b.started_at)-Date.parse(a.started_at));
  const down = items.filter(m=>m.status==="down" && !m.paused).length;
  const up = items.filter(m=>m.status==="up" && !m.paused).length;
  const paused = items.filter(m=>m.paused).length;
  const total = items.length;
  const uptime24 = total ? (items.reduce((sum,m)=>sum+m.uptime_24h,0)/total).toFixed(2) : "—";
  const uptime30 = total ? (items.reduce((sum,m)=>sum+m.uptime_30d,0)/total).toFixed(2) : "—";
  const active = incidents.filter(event=>!event.resolved_at);
  const expired = monitors.error instanceof APIError && monitors.error.status===401;

  if(session.isLoading) return <main className="auth-stage"><div className="auth-loading">echo<span className="loading-dot"/></div></main>;

  if(!session.data?.authenticated || expired) return (
    <main className="auth-stage">
      <div className="auth-shell">
        <section className="auth-story">
          <Link className="brand" href="/"><span className="brand-mark">e</span><span>echo<span className="brand-note">Reliability workspace</span></span></Link>
          <div className="auth-story-copy">
            <span className="eyebrow">ONE OPERATING VIEW</span>
            <h1>Know when it breaks. Know when it&apos;s back.</h1>
            <p>Echo turns endpoint checks into a clear service record, so your team can act on evidence instead of alerts.</p>
          </div>
          <div className="auth-story-foot"><i/>Continuous monitoring, without the noise.</div>
        </section>
        <form className="auth-form" onSubmit={loginForm.handleSubmit(value=>login.mutate(value))}>
          <span className="eyebrow">WORKSPACE LOGIN</span>
          <h2>Enter Echo</h2>
          <p>Use your tenant account to open the live service record.</p>
          <label htmlFor="admin-email">Email address</label>
          <input id="admin-email" autoFocus type="email" autoComplete="username" placeholder="you@company.com" {...loginForm.register("email",{required:true})}/>
          <label htmlFor="admin-password">Password</label>
          <input id="admin-password" type="password" autoComplete="current-password" placeholder="Enter your password" {...loginForm.register("password",{required:true})}/>
          {login.isError && <small className="form-error">{(login.error as Error).message}</small>}
          <Button className="auth-submit" size="lg" disabled={login.isPending}>{login.isPending ? "Opening workspace…" : "Open workspace"}</Button>
          <small className="private-note"><ShieldCheck size={14}/> Protected by a secure HttpOnly session</small>
        </form>
      </div>
    </main>
  );

  return (
    <main className="app-shell">
      <WorkspaceHeader/>
      <div className="workspace">
        <header className="page-heading command-center-heading">
          <div><span className="eyebrow">LIVE SERVICE RECORD</span><h1>Good {timeOfDay()}.</h1><p>Here is the state of your monitored services, the latest response signal, and anything that needs attention.</p></div>
          <div className="page-heading-meta"><i/> Refreshing every 15 seconds</div>
        </header>
        {monitors.isError && <div className="inline-error">Couldn&apos;t load your workspace: {(monitors.error as Error).message}</div>}
        <section className={`dashboard-hero ${!total ? "dashboard-hero-empty" : ""}`}>
          <div className="dashboard-hero-main">
            <div><span className="eyebrow">CURRENT OPERATING STATE</span><h2>{!total ? "Start monitoring your services" : down ? `${down} service${down===1?"":"s"} need attention` : "Every monitored service is healthy"}</h2><p>{!total ? "Add an endpoint to see live health, response activity, and incident history here." : down ? "Review the active incidents and affected endpoints below." : `${up} endpoints are operational${paused ? ` and ${paused} are paused` : ""}. Echo is checking them on schedule.`}</p>{!total && <Link className="dashboard-empty-cta" href="/monitors">Add your first monitor <ArrowRight size={15}/></Link>}</div>
            <div className="dashboard-hero-foot"><span><i/> {!total ? "Monitoring not set up" : down ? "Action required" : "No active disruption"}</span><span>{total} monitored endpoints</span></div>
          </div>
          <div className="dashboard-score"><div className="score-ring"><div><strong>{total ? `${Math.round(up/total*100)}%` : "—"}</strong><span>{total ? "Fleet healthy" : "No fleet data"}</span></div></div></div>
        </section>
        <section className="dashboard-metrics">
          <Metric label="24 hour availability" value={`${uptime24}${total?"%":""}`} detail="Across every endpoint" icon={<Activity size={16}/>}/>
          <Metric label="30 day availability" value={`${uptime30}${total?"%":""}`} detail="Long-term reliability" icon={<Clock3 size={16}/>}/>
          <Metric label="Active incidents" value={`${active.length}`} detail={active.length ? "Requires review" : "No unresolved incidents"} icon={<Siren size={16}/>}/>
          <Metric label="Monitored services" value={`${total}`} detail={`${up} healthy · ${paused} paused`} icon={<ShieldCheck size={16}/>}/>
        </section>
        <section className="dashboard-grid">
          <div>
            <article className="dashboard-panel">
              <div className="panel-heading"><div><span className="eyebrow">RESPONSE SIGNAL</span><h2>Recent check activity</h2><p>{chartMonitor ? `Response times for ${chartMonitor.name}.` : "Response times will appear after you add a monitor."}</p></div>{items.length > 1 ? <label className="chart-monitor-select"><span>Monitor</span><select aria-label="Choose monitor for response chart" value={chartMonitor?.id ?? ""} onChange={event=>setChartMonitorId(Number(event.target.value))}>{items.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label> : <span className="page-heading-meta"><i/> Live</span>}</div>
              <ResponseChart checks={checks} emptyMessage={chartMonitor ? "Response history will appear after the first checks complete." : "Add a monitor to start collecting response history."}/>
              <div className="chart-axis"><span>Earlier checks</span><span>Latest checks</span></div>
              <div className="chart-legend"><span><i/>Successful</span><span><i/>Failed</span><span>{checks.length} recent checks{chartMonitor ? ` · ${chartMonitor.name}` : ""}</span></div>
            </article>
            <article className="dashboard-panel" style={{marginTop:18}}>
              <div className="panel-heading"><div><span className="eyebrow">EVENT RECORD</span><h2>Latest incidents</h2><p>Newest outages and recoveries.</p></div><Link className="panel-link" href="/incidents">Full timeline <ArrowRight size={13}/></Link></div>
              {incidentQueries.some(q=>q.isLoading) ? <div className="list-placeholder">Loading incident record…</div> : incidents.length ? <div>{incidents.slice(0,4).map(event=><IncidentRow key={event.id} event={event}/>)}</div> : <div className="empty-note"><span><Check size={18}/> No incidents recorded</span></div>}
            </article>
          </div>
          <aside className="dashboard-panel">
            <div className="panel-heading"><div><span className="eyebrow">ENDPOINTS</span><h2>Fleet state</h2><p>Current status of your monitored services.</p></div></div>
            <div className="fleet-list-compact">{items.slice(0,8).map(m=><div className={`fleet-row ${m.paused?"paused":m.status}`} key={m.id}><i/><div><strong>{m.name}</strong><span>{m.url}</span></div><b>{m.paused?"Paused":m.status==="up"?"Healthy":"Down"}</b></div>)}</div>
            <Link className="panel-link" href="/monitors" style={{marginTop:18}}>Manage endpoints <ArrowRight size={13}/></Link>
          </aside>
        </section>
        <footer className="workspace-footer"><span>Echo · Reliability workspace</span><span>Checks run from your Echo instance</span></footer>
      </div>
    </main>
  );
}

function Metric({label,value,detail,icon}:{label:string;value:string;detail:string;icon:React.ReactNode}) {
  return <article className="dashboard-metric"><div className="dashboard-metric-icon">{icon}</div><span>{label}</span><strong>{value}</strong><small>{detail}</small></article>;
}

function ResponseChart({checks,emptyMessage}:{checks:CheckPoint[];emptyMessage:string}) {
  if(!checks.length) return <div className="chart-empty">{emptyMessage}</div>;
  const max=Math.max(...checks.map(c=>c.response_time_ms),100);
  const path=checks.map((c,i)=>`${i?"L":"M"}${12+i/Math.max(1,checks.length-1)*576},${130-c.response_time_ms/max*96}`).join(" ");
  const fill=`${path} L588,138 L12,138 Z`;
  return <div className="chart-wrap"><div className="chart-guides"><i/><i/><i/><i/></div><svg className="response-chart" viewBox="0 0 600 145" preserveAspectRatio="none" role="img" aria-label="Response time for recent checks"><defs><linearGradient id="responseFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#315cff" stopOpacity=".18"/><stop offset="100%" stopColor="#315cff" stopOpacity="0"/></linearGradient></defs><path d={fill} fill="url(#responseFill)"/><path d={path} fill="none" stroke="#315cff" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>{checks.map((c,i)=><circle key={`${c.id}-${i}`} cx={12+i/Math.max(1,checks.length-1)*576} cy={130-c.response_time_ms/max*96} r="2.8" fill={c.success?"#315cff":"#d94736"} vectorEffect="non-scaling-stroke"/>)}</svg></div>;
}

function IncidentRow({event}:{event:Incident & {monitor:Monitor}}) {
  const open=!event.resolved_at;
  return <div className={`event-row ${open?"open":""}`}><i/><div><strong>{event.monitor.name}</strong><span>{event.summary}</span></div><time>{new Date(event.started_at).toLocaleDateString()}</time></div>;
}

function timeOfDay() {
  const hour=new Date().getHours();
  if(hour<12) return "morning";
  if(hour<18) return "afternoon";
  return "evening";
}
