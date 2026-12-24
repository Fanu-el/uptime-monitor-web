"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowUpRightFromSquare, Globe2 } from "lucide-react";
import { api } from "@/lib/api";

export default function StatusPage({ slug = "legacy" }: { slug?: string }) {
  const query = useQuery({
    queryKey: ["public-status", slug],
    queryFn: () => api.status(slug),
    refetchInterval: 30_000,
  });
  const monitors = query.data ?? [];
  const failed = monitors.filter(
    (m) => m.status === "down" && !m.paused,
  ).length;
  const healthy = monitors.filter((m) => m.status === "up" && !m.paused).length;
  return (
    <main className="status-page">
      <header className="status-topbar">
        <Link className="wordmark" href="/">
          <span className="brand-glyph">e</span> echo
        </Link>
        <span>
          LIVE SERVICE STATUS <ArrowUpRightFromSquare size={12} />
        </span>
      </header>
      <section className="status-main">
        <div className="status-hero">
          <span className="eyebrow">LIVE SERVICE HEALTH</span>
          <h1>Availability at a glance</h1>
          <p>Current state for every publicly listed service, refreshed automatically.</p>
          <div className="status-metrics">
            <span><b>{query.isError ? "—" : healthy}</b> operational</span>
            <span><b>{query.isError ? "—" : failed}</b> disrupted</span>
            <span><b>{query.isError ? "—" : monitors.length - healthy - failed}</b> paused</span>
          </div>
        </div>
        <div
          className={`status-overall ${query.isLoading ? "is-loading" : query.isError || failed ? "is-bad" : ""}`}
        >
          <i />
          {query.isLoading
            ? "Loading service status…"
            : query.isError
              ? "Service status is currently unavailable"
              : monitors.length === 0
                ? "No public services are listed"
              : failed
              ? `${failed} service${failed === 1 ? " is" : "s are"} experiencing issues`
              : "All systems operational"}
          <span>
            {healthy} of {monitors.length} services healthy
          </span>
        </div>
        {query.isError && (
          <div className="status-error">
            We couldn’t load the latest service status. Please try again
            shortly.
          </div>
        )}
        <div className="status-list">
          <div className="status-list-heading">
            <span>SERVICE</span>
            <span>LIVE STATUS</span>
          </div>
          {query.isLoading ? (
            <div className="status-loading">
              <Globe2 size={15} /> Checking current status…
            </div>
          ) : monitors.length ? (
            monitors.map((m) => (
              <div className="status-row" key={m.id}>
                <div>
                  <span
                    className={`status-orb ${m.paused ? "paused" : m.status}`}
                  >
                    <i />
                  </span>
                  <span>
                    <b>{m.name}</b>
                    <small>{safeHostname(m.url)}</small>
                  </span>
                </div>
                <span
                  className={
                    m.paused
                      ? "service-paused"
                      : m.status === "up"
                        ? "service-up"
                        : "service-down"
                  }
                >
                  {m.paused
                    ? "Paused"
                    : m.status === "up"
                      ? "Operational"
                      : "Service disruption"}
                </span>
              </div>
            ))
          ) : (
            <div className="status-empty">
              No public services are listed right now.
            </div>
          )}
        </div>
        <footer className="status-foot">
          <span>Powered by Echo uptime monitoring</span>
          <span>Refreshes every 30 seconds</span>
        </footer>
      </section>
    </main>
  );
}

function safeHostname(value: string) {
  try {
    return new URL(value).hostname;
  } catch {
    return value;
  }
}
