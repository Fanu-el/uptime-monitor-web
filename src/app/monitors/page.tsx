"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Activity,
  ChevronDown,
  ExternalLink,
  Globe2,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { api, monitorSchema, type Monitor, type MonitorInput } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { WorkspacePage } from "@/components/workspace/workspace-chrome";

export default function MonitorsPage() {
  const client = useQueryClient();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState<Monitor | null>(null);
  const [dialog, setDialog] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const monitors = useQuery({
    queryKey: ["monitors"],
    queryFn: api.monitors,
    refetchInterval: 15_000,
  });
  const items = useMemo(() => monitors.data ?? [], [monitors.data]);
  const form = useForm<z.input<typeof monitorSchema>, unknown, MonitorInput>({
    resolver: zodResolver(monitorSchema),
    defaultValues: {
      name: "",
      url: "",
      interval_seconds: 60,
      timeout_seconds: 10,
      expected_status: "200",
      published: true,
    },
  });
  const save = useMutation({
    mutationFn: (value: MonitorInput) =>
      editing ? api.update(editing.id, value) : api.create(value),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["monitors"] });
      setDialog(false);
      setEditing(null);
      form.reset();
    },
  });
  const toggle = useMutation({
    mutationFn: ({ id, paused }: { id: number; paused: boolean }) =>
      api.update(id, { paused }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["monitors"] }),
  });
  const remove = useMutation({
    mutationFn: api.remove,
    onSuccess: () => {
      setConfirmDelete(false);
      setSelectedId(null);
      client.invalidateQueries({ queryKey: ["monitors"] });
    },
  });
  const visible = useMemo(
    () =>
      items.filter(
        (m) =>
          (filter === "all" ||
            (filter === "up" && m.status === "up" && !m.paused) ||
            (filter === "down" && m.status === "down" && !m.paused) ||
            (filter === "paused" && m.paused)) &&
          `${m.name} ${m.url}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [items, filter, query],
  );
  const selected = visible.find((monitor) => monitor.id === selectedId) ?? visible[0] ?? null;
  function create() {
    setEditing(null);
    form.reset({
      name: "",
      url: "",
      interval_seconds: 60,
      timeout_seconds: 10,
      expected_status: "200",
      published: true,
    });
    setDialog(true);
  }
  function edit(m: Monitor) {
    setEditing(m);
    form.reset({
      name: m.name,
      url: m.url,
      interval_seconds: m.interval_seconds,
      timeout_seconds: m.timeout_seconds,
      expected_status: m.expected_status.join(", "),
      published: m.published ?? true,
    });
    setDialog(true);
  }
  return (
    <WorkspacePage>
      <div className="page-heading">
        <div>
          <div className="date-line">
            <span>WORKSPACE</span>
            <i>/</i>
            <span>MONITORS</span>
          </div>
          <h1>Endpoint registry</h1>
          <p>Configure, inspect, and control every monitored service from one table.</p>
        </div>
        <Button onClick={create} size="lg" aria-label="New monitor" title="New monitor">
          <Plus size={16} />
          <span className="button-label">New monitor</span>
        </Button>
      </div>
      <div className="monitor-workbench">
        <aside className="monitor-rail">
          <div className="monitor-rail-summary">
            <div><strong>{items.length}</strong><span>All</span></div>
            <div><strong>{items.filter((m) => m.status === "up" && !m.paused).length}</strong><span>Healthy</span></div>
            <div><strong>{items.filter((m) => m.status === "down" && !m.paused).length}</strong><span>Down</span></div>
            <div><strong>{items.filter((m) => m.paused).length}</strong><span>Paused</span></div>
          </div>
          <div className="toolbar">
          <label className="search-field">
            <Search size={15} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search services"
            />
          </label>
          <label className="select-field">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="Filter monitors"
            >
              <option value="all">All services</option>
              <option value="up">Operational</option>
              <option value="down">Down</option>
              <option value="paused">Paused</option>
            </select>
            <ChevronDown size={14} />
          </label>
          </div>
          {monitors.isError && (
            <div className="inline-error">{(monitors.error as Error).message}</div>
          )}
          {monitors.isLoading ? (
            <div className="list-placeholder">Loading monitors…</div>
          ) : visible.length ? (
            <div className="monitor-list">
              {visible.map((m) => (
                <button
                  type="button"
                  key={m.id}
                  className={`monitor-list-item ${selected?.id === m.id ? "selected" : ""}`}
                  onClick={() => { setSelectedId(m.id); toggle.reset(); remove.reset(); }}
                >
                  <span className={`monitor-status ${m.paused ? "paused" : m.status}`}><i /></span>
                  <span className="monitor-list-copy">
                    <strong>{m.name}</strong>
                    <small>{m.url}</small>
                  </span>
                  <span className="monitor-list-state">{m.paused ? "Paused" : m.status === "up" ? "Healthy" : "Down"}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="empty-state monitor-empty">
              <span className="empty-orbit"><Globe2 size={24} /></span>
              <h3>{items.length ? "No services match" : "Your monitoring starts here"}</h3>
              <p>{items.length ? "Change the search or filter." : "Add your first endpoint and Echo will start checking it."}</p>
              {!items.length && <Button onClick={create}><Plus size={15} /> Add monitor</Button>}
            </div>
          )}
          <div className="list-caption"><span><b>{visible.length}</b> of {items.length}</span><span>Live</span></div>
        </aside>
        {selected ? (
          <section className="monitor-inspector">
            <div className="monitor-inspector-top">
              <div>
                <span className="eyebrow">SELECTED ENDPOINT</span>
                <h2>{selected.name}</h2>
                <a href={selected.url} target="_blank" rel="noreferrer">{selected.url}<ExternalLink size={12}/></a>
              </div>
              <span className={`inspector-state ${selected.paused ? "paused" : selected.status}`}>
                <i />{selected.paused ? "Paused" : selected.status === "up" ? "Operational" : "Down"}
              </span>
            </div>
            <div className="monitor-inspector-grid">
              <div><span>Last response</span><strong>{selected.last_response_ms == null ? "—" : `${selected.last_response_ms} ms`}</strong></div>
              <div><span>24 hour uptime</span><strong>{selected.uptime_24h.toFixed(2)}%</strong></div>
              <div><span>30 day uptime</span><strong>{selected.uptime_30d.toFixed(2)}%</strong></div>
            </div>
            <div className="monitor-inspector-config">
              <div><span>Check interval</span><strong>{selected.interval_seconds}s</strong></div>
              <div><span>Request timeout</span><strong>{selected.timeout_seconds}s</strong></div>
              <div><span>Accepted codes</span><strong>{selected.expected_status.join(", ")}</strong></div>
              <div><span>Status page</span><strong>{selected.published ? "Published" : "Hidden"}</strong></div>
            </div>
            <div className="monitor-inspector-actions">
              <button className="button secondary" onClick={() => edit(selected)}><Activity size={15}/> Edit monitor</button>
              <button className="button secondary" disabled={toggle.isPending} onClick={() => { toggle.reset(); toggle.mutate({ id: selected.id, paused: !selected.paused }); }}>
                {selected.paused ? <Play size={15}/> : <Pause size={15}/>} {selected.paused ? "Resume" : "Pause"}
              </button>
              <button className="button danger" disabled={remove.isPending} onClick={() => setConfirmDelete(true)}><Trash2 size={15}/> Delete</button>
            </div>
            {toggle.isError && <div className="inline-error" role="alert">Couldn&apos;t update this monitor: {(toggle.error as Error).message}</div>}
            {toggle.isSuccess && <div className="action-feedback" role="status">Monitor {toggle.variables?.paused ? "paused" : "resumed"}.</div>}
            {remove.isError && <div className="inline-error" role="alert">Couldn&apos;t delete this monitor: {(remove.error as Error).message}</div>}
          </section>
        ) : (
          <section className="monitor-inspector monitor-inspector-empty"><Globe2 size={24}/><h2>No endpoint selected</h2><p>Add or select a monitor to inspect it.</p></section>
        )}
      </div>
      {dialog && (
        <div className="modal-backdrop" onMouseDown={() => setDialog(false)}>
          <form
            className="monitor-modal"
            onSubmit={form.handleSubmit((v) => save.mutate(v))}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <span className="modal-mark">
                <Globe2 size={18} />
              </span>
              <button
                type="button"
                className="icon-button modal-close"
                onClick={() => setDialog(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
              <span className="eyebrow">MONITOR CONFIGURATION</span>
              <h2>{editing ? "Edit monitor" : "Add a monitor"}</h2>
              <p>Choose the endpoint Echo should keep checking.</p>
            </div>
            <div className="modal-fields">
              <FormField
                label="Display name"
                error={form.formState.errors.name?.message}
              >
                <input
                  autoFocus
                  {...form.register("name")}
                  placeholder="Production API"
                />
              </FormField>
              <FormField
                label="Endpoint URL"
                error={form.formState.errors.url?.message}
              >
                <input
                  {...form.register("url")}
                  placeholder="https://api.example.com/health"
                />
              </FormField>
              <div className="modal-fields-row">
                <FormField
                  label="Check interval"
                  hint="Minimum 30 seconds"
                  error={form.formState.errors.interval_seconds?.message}
                >
                  <input type="number" {...form.register("interval_seconds")} />
                </FormField>
                <FormField
                  label="Request timeout"
                  error={form.formState.errors.timeout_seconds?.message}
                >
                  <input type="number" {...form.register("timeout_seconds")} />
                </FormField>
              </div>
              <FormField
                label="Expected status codes"
                hint="Separate multiple values with commas, for example 200, 404"
                error={form.formState.errors.expected_status?.message}
              >
                <input
                  inputMode="numeric"
                  {...form.register("expected_status")}
                  placeholder="200, 404"
                />
              </FormField>
              <label className="publish-check">
                <input type="checkbox" {...form.register("published")} />
                <span>
                  <b>Publish on status page</b>
                  <small>Show this service on your public status page.</small>
                </span>
              </label>
              {save.isError && (
                <div className="inline-error">
                  {(save.error as Error).message}
                </div>
              )}
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={() => setDialog(false)}
              >
                Cancel
              </button>
              <Button size="lg" disabled={save.isPending}>
                {save.isPending
                  ? "Saving…"
                  : editing
                    ? "Save changes"
                    : "Create monitor"}
              </Button>
            </div>
          </form>
        </div>
      )}
      {confirmDelete && selected && <div className="modal-backdrop" onMouseDown={() => setConfirmDelete(false)}><section className="confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-monitor-title" aria-describedby="delete-monitor-description" onMouseDown={e => e.stopPropagation()}><span className="modal-mark danger-mark"><Trash2 size={18}/></span><span className="eyebrow">REMOVE MONITOR</span><h2 id="delete-monitor-title">Delete {selected.name}?</h2><p id="delete-monitor-description">This removes the endpoint and its recorded checks and incidents. This action can&apos;t be undone.</p>{remove.isError && <div className="inline-error" role="alert">Couldn&apos;t delete this monitor: {(remove.error as Error).message}</div>}<div className="modal-actions"><button className="cancel-button" onClick={() => setConfirmDelete(false)}>Cancel</button><button className="button danger" disabled={remove.isPending} onClick={() => remove.mutate(selected.id)}>{remove.isPending ? "Deleting…" : "Delete monitor"}</button></div></section></div>}
    </WorkspacePage>
  );
}

function FormField({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="form-field">
      <span>{label}</span>
      {children}
      {hint && <small className="field-hint">{hint}</small>}
      {error && <small className="form-error">{error}</small>}
    </label>
  );
}
