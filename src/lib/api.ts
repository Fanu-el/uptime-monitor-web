import { z } from "zod";
const statusCodeList = z
  .string()
  .trim()
  .min(1, "Enter at least one expected status")
  .transform((value, context) => {
    const values = value.split(",").map((item) => Number(item.trim()));
    if (
      values.some(
        (item) =>
          !Number.isInteger(item) || item < 100 || item > 599,
      )
    ) {
      context.addIssue({
        code: "custom",
        message: "Use comma-separated status codes from 100 to 599",
      });
      return z.NEVER;
    }
    if (new Set(values).size !== values.length) {
      context.addIssue({
        code: "custom",
        message: "Expected status codes must be unique",
      });
      return z.NEVER;
    }
    return values;
  });

export const monitorSchema = z.object({
  name: z.string().trim().min(1, "Give this monitor a name").max(80),
  url: z
    .url("Enter a valid http or https URL")
    .refine(
      (value) => /^https?:\/\//i.test(value),
      "Only HTTP and HTTPS URLs are supported",
    ),
  interval_seconds: z.coerce
    .number()
    .int()
    .min(30, "Checks must be at least 30 seconds apart"),
  timeout_seconds: z.coerce.number().int().min(1).max(60),
  expected_status: statusCodeList,
  published: z.boolean(),
});
export type MonitorInput = z.infer<typeof monitorSchema>;
export type Monitor = {
  id: number;
  name: string;
  url: string;
  interval_seconds: number;
  timeout_seconds: number;
  expected_status: number[];
  status: "up" | "down";
  paused: boolean;
  published?: boolean;
  last_response_ms: number | null;
  uptime_24h: number;
  uptime_30d: number;
};
export type User = { id: number; email: string; role: "super_admin" | "tenant_admin" | "tenant_member"; tenant_id: number | null; tenant_name?: string; tenant_slug?: string };
export type Session = { authenticated: boolean; user?: User };
export type Tenant = { id:number; name:string; slug:string; status:"active"|"suspended"; created_at:string; monitor_count:number };
export type TenantUser = { id:number; name:string; email:string; role:"tenant_admin"|"tenant_member"; active:boolean; telegram_chat_id:string; created_at:string };
const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3798";
export class APIError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new APIError(data.error ?? `API returned ${res.status}`, res.status);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}
export const api = {
  session: () => request<Session>("/api/auth/session"),
  login: (email: string, password: string) =>
    request<Session>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<void>("/api/auth/logout", { method: "POST" }),
  monitors: () => request<Monitor[]>("/api/monitors"),
  create: (value: MonitorInput) =>
    request<Monitor>("/api/monitors", {
      method: "POST",
      body: JSON.stringify(value),
    }),
  update: (id: number, value: Partial<MonitorInput> & { paused?: boolean }) =>
    request<Monitor>(`/api/monitors/${id}`, {
      method: "PATCH",
      body: JSON.stringify(value),
    }),
  remove: (id: number) =>
    request<void>(`/api/monitors/${id}`, { method: "DELETE" }),
  checks: (id: number) =>
    request<
      {
        id: number;
        response_time_ms: number;
        success: boolean;
        created_at: string;
      }[]
    >(`/api/monitors/${id}/checks`),
  incidents: (id: number) =>
    request<unknown[]>(`/api/monitors/${id}/incidents`),
  status: (slug: string) => request<Monitor[]>(`/api/public/status/${encodeURIComponent(slug)}`),
  tenants: () => request<Tenant[]>("/api/admin/tenants"),
  createTenant: (data: {name:string;slug:string;email:string;password:string}) => request<Tenant>("/api/admin/tenants",{method:"POST",body:JSON.stringify(data)}),
  setTenantStatus: (id:number,status:"active"|"suspended") => request<{status:string}>(`/api/admin/tenants/${id}`,{method:"PATCH",body:JSON.stringify({status})}),
  adminMonitors: () => request<{id:number;tenant_id:number;tenant_name:string;name:string;url:string;status:string;paused:boolean}[]>("/api/admin/monitors"),
  telegram: () => request<{configured:boolean;bot_username:string}>("/api/tenant/telegram"),
  connectTelegram: (bot_token:string) => request<{configured:boolean;bot_username:string}>("/api/tenant/telegram/connect",{method:"POST",body:JSON.stringify({bot_token})}),
  authorizeTelegram: (code:string) => request<{linked:boolean;expires_in_days:number}>("/api/telegram/authorize",{method:"POST",body:JSON.stringify({code})}),
  tenantUsers: () => request<TenantUser[]>("/api/tenant/users"),
  addTenantUser: (value:{name:string;email:string;password:string}) => request<TenantUser>("/api/tenant/users",{method:"POST",body:JSON.stringify(value)}),
  setTenantUserActive: (id:number,active:boolean) => request<{active:boolean}>(`/api/tenant/users/${id}`,{method:"PATCH",body:JSON.stringify({active})}),
  profile: () => request<{telegram_chat_id:string}>("/api/profile"),
  updateProfile: (telegram_chat_id:string) => request<{telegram_chat_id:string}>("/api/profile",{method:"PATCH",body:JSON.stringify({telegram_chat_id})}),
  updatePassword: (current_password:string,new_password:string) => request<void>("/api/profile/password",{method:"PATCH",body:JSON.stringify({current_password,new_password})}),
};
