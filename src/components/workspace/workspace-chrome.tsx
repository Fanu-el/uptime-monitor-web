"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ArrowUpRightFromSquare,
  Building2,
  ContactRound,
  LayoutDashboard,
  LogOut,
  Siren,
  Globe2,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";

export function WorkspaceGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const session = useQuery({
    queryKey: ["session"],
    queryFn: api.session,
    retry: false,
  });
  useEffect(() => {
    if (!session.isLoading && !session.data?.authenticated) router.replace("/");
    if (!session.isLoading && session.data?.user?.role === "super_admin" && !pathname.startsWith("/admin")) router.replace("/admin");
    if (!session.isLoading && session.data?.user?.role === "tenant_admin" && pathname.startsWith("/admin")) router.replace("/");
    if (!session.isLoading && session.data?.user?.role === "tenant_member" && ["/monitors", "/settings", "/team"].some((path) => pathname.startsWith(path))) router.replace("/");
  }, [pathname, router, session.data?.authenticated, session.data?.user?.role, session.isLoading]);
  if (session.isLoading)
    return (
      <main className="auth-stage">
        <div className="auth-loading">
          echo
          <span className="loading-dot" />
        </div>
      </main>
    );
  if (!session.data?.authenticated)
    return (
      <main className="auth-stage">
        <div className="auth-loading">Returning to sign in…</div>
      </main>
    );
  return <>{children}</>;
}

export function PlatformHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const client = useQueryClient();
  const logout = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      client.setQueryData(["session"], { authenticated: false });
      client.removeQueries();
      router.push("/");
    },
  });
  const links = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/tenants", label: "Tenants", icon: Building2 },
  ];
  return (
    <header className="platform-topbar">
      <Link className="brand" href="/admin"><span className="brand-mark">e</span><span>echo<span className="brand-note">Platform</span></span></Link>
      <nav className="main-nav" aria-label="Platform navigation">
        {links.map((item) => <Link key={item.href} className={pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href)) ? "nav-current" : ""} href={item.href}><item.icon size={17}/><span>{item.label}</span></Link>)}
      </nav>
      <div className="topbar-actions">
        <span className="topbar-context"><strong>Super administrator</strong><small>Platform access</small></span>
        <button className="icon-button" onClick={() => logout.mutate()} aria-label="Sign out" title="Sign out"><LogOut size={16}/></button>
      </div>
    </header>
  );
}

export function WorkspaceHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const client = useQueryClient();
  const session = useQuery({ queryKey: ["session"], queryFn: api.session, retry: false });
  const monitors = useQuery({
    queryKey: ["monitors"],
    queryFn: api.monitors,
    refetchInterval: 15_000,
    enabled: session.data?.user?.role === "tenant_admin" || session.data?.user?.role === "tenant_member",
  });
  const logout = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      client.setQueryData(["session"], { authenticated: false });
      client.removeQueries({ queryKey: ["monitors"] });
      router.push("/");
    },
  });
  const down =
    monitors.data?.filter((m) => m.status === "down" && !m.paused).length ?? 0;
  const account = session.data?.user;
  const links = [
    { href: "/", label: "Command center", icon: LayoutDashboard },
    ...(account?.role === "tenant_admin" ? [{ href: "/monitors", label: "Monitors", icon: Activity, count: monitors.data?.length }] : []),
    { href: "/incidents", label: "Incidents", icon: Siren, alert: down },
    ...(account?.role === "tenant_admin" ? [{ href: "/settings", label: "Telegram", icon: Globe2 }, { href: "/team", label: "Team access", icon: Users }] : []),
  ];
  return (
    <header className="app-topbar">
      <Link className="brand" href="/"><span className="brand-mark">e</span><span>echo<span className="brand-note">Operations</span></span></Link>
      <nav className="main-nav" aria-label="Main navigation">
        {links.map((item) => <Link key={item.href} className={pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href)) ? "nav-current" : ""} href={item.href}><item.icon size={17}/><span>{item.label}</span>{item.count != null && <span className="nav-count">{item.count}</span>}{item.alert ? <span className="nav-alert">{item.alert}</span> : null}</Link>)}
      </nav>
      <div className="topbar-actions">
        <Link className="public-link" href={account?.tenant_slug ? `/status/${account.tenant_slug}` : "/status"}><Globe2 size={16}/><span>Public status page</span><ArrowUpRightFromSquare size={13}/></Link>
        <Link className="icon-button" href="/profile" aria-label="My profile" title="My profile"><ContactRound size={16}/></Link>
        <span className="topbar-context"><strong>{account?.tenant_name ?? "Echo admin"}</strong><small>{account?.email}</small></span>
        <button className="icon-button" onClick={() => logout.mutate()} aria-label="Sign out" title="Sign out"><LogOut size={16}/></button>
      </div>
    </header>
  );
}

export function WorkspacePage({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceGate>
      <main className="app-shell">
        <WorkspaceHeader />
        <div className="workspace route-workspace">
          {children}
          <footer className="workspace-footer">
            <span>
              echo <i>·</i> uptime intelligence
            </span>
            <span>Checks run from your Echo instance</span>
          </footer>
        </div>
      </main>
    </WorkspaceGate>
  );
}
