"use client";

import { useMemo } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Check, Siren } from "lucide-react";
import { api, type Monitor } from "@/lib/api";
import { WorkspacePage } from "@/components/workspace/workspace-chrome";

type Incident = {
  id: number;
  monitor_id: number;
  started_at: string;
  resolved_at: string | null;
  summary: string;
};

export default function IncidentsPage() {
  const monitors = useQuery({
    queryKey: ["monitors"],
    queryFn: api.monitors,
    refetchInterval: 15_000,
  });
  const items = useMemo(() => monitors.data ?? [], [monitors.data]);
  const results = useQueries({
    queries: items.map((m) => ({
      queryKey: ["incidents", m.id],
      queryFn: () => api.incidents(m.id) as Promise<Incident[]>,
    })),
  });
  const incidents = useMemo(
    () =>
      results
        .flatMap((result, i) =>
          (result.data ?? []).map((incident) => ({
            ...incident,
            monitor: items[i],
          })),
        )
        .filter(
          (incident): incident is Incident & { monitor: Monitor } =>
            !!incident.monitor,
        )
        .sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at)),
    [results, items],
  );
  const open = incidents.filter((i) => !i.resolved_at);
  return (
    <WorkspacePage>
      <div className="page-heading">
        <div>
          <div className="date-line">
            <span>WORKSPACE</span>
            <i>/</i>
            <span>INCIDENTS</span>
          </div>
          <h1>Incident record</h1>
          <p>Trace every disruption, its impact, and its recovery in one chronological record.</p>
        </div>
      </div>
      <div className="incident-layout">
        <aside className="incident-index">
          <span className="eyebrow">ACTIVE NOW</span>
          <strong>{open.length}</strong>
          <p>{open.length ? "Unresolved incidents require investigation." : "No unresolved disruptions."}</p>
          <div className="incident-index-rule" />
          <div className="incident-index-stat"><span>Monitored</span><b>{items.length}</b></div>
          <div className="incident-index-stat"><span>Recorded</span><b>{incidents.length}</b></div>
          <div className="incident-index-stat"><span>Resolved</span><b>{incidents.length - open.length}</b></div>
        </aside>
        <section>
          <div className="incident-list-heading">
            <div>
              <span className="eyebrow">EVENT LOG</span>
              <h2>All incidents</h2>
            </div>
            <span>Newest first</span>
          </div>
          {monitors.isError ? (
            <div className="inline-error" role="alert">Couldn&apos;t load monitors: {(monitors.error as Error).message}</div>
          ) : results.some((r) => r.isError) ? (
            <div className="inline-error" role="alert">Couldn&apos;t load incident history for one or more monitors. Refresh the page to try again.</div>
          ) : monitors.isLoading || results.some((r) => r.isLoading) ? (
            <div className="incident-page-list"><div className="list-placeholder">Loading incident history…</div></div>
          ) : (
            <div className="incident-timeline">
              {incidents.length ? incidents.map((event) => <IncidentRow key={event.id} event={event} />) : (
                <div className="empty-state"><span className="empty-orbit"><Check size={23} /></span><h3>No incidents so far</h3><p>When a monitor detects an outage, its timeline will appear here.</p></div>
              )}
            </div>
          )}
        </section>
      </div>
      <div className="incidents-footnote">
        <ArrowUpRight size={14} /> Incidents open after three consecutive failed
        checks and resolve on the first successful check.
      </div>
    </WorkspacePage>
  );
}

function IncidentRow({ event }: { event: Incident & { monitor: Monitor } }) {
  const active = !event.resolved_at;
  const started = new Date(event.started_at);
  const duration = event.resolved_at
    ? formatDuration(started, new Date(event.resolved_at))
    : formatDuration(started, new Date());
  return (
    <article className="incident-card">
      <span className={`incident-mark ${active ? "open" : ""}`}>
        {active ? <Siren size={16} /> : <Check size={16} />}
      </span>
      <div className="incident-copy">
        <h3>{event.monitor.name}</h3>
        <p>{event.summary}</p>
        <small>{event.monitor.url}</small>
      </div>
      <div className="incident-meta">
        <strong>{active ? "Ongoing" : "Resolved"} · {duration}</strong>
        <span>
          {started.toLocaleString()}
        </span>
      </div>
    </article>
  );
}

function formatDuration(from: Date, to: Date) {
  const total = Math.max(0, Math.floor((to.getTime() - from.getTime()) / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
