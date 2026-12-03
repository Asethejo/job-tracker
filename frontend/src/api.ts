import type { Activity, ActivityType, Application, ApplicationDetail, Contact, Stats, Status, User } from "./types";

const TOKEN_KEY = "jt_token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  const token = tokenStore.get();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`/api${path}`, { ...init, headers });
  // Session expired or account removed: send the user back to the login page
  if (res.status === 401 && token) {
    tokenStore.clear();
    localStorage.removeItem("jt_user");
    window.location.reload();
    return undefined as T;
  }
  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}

export interface ApplicationInput {
  company: string;
  role: string;
  status: Status;
  appliedOn: string;
  followUpOn: string | null;
  notes: string | null;
  jobUrl: string | null;
  priority: number;
  interviewAt: string | null;
}

export interface ContactInput {
  name: string;
  email: string | null;
  title: string | null;
  applicationId?: string | null;
}

interface AuthResponse {
  token: string;
  user: User;
}

const json = (body: unknown) => JSON.stringify(body);

export const api = {
  register: (body: { email: string; password: string; name: string }) =>
    request<AuthResponse>("/auth/register", { method: "POST", body: json(body) }),

  login: (body: { email: string; password: string }) =>
    request<AuthResponse>("/auth/login", { method: "POST", body: json(body) }),

  stats: () => request<Stats>("/applications/stats"),

  list: (params: { status?: Status | ""; search?: string }) => {
    const query = new URLSearchParams();
    if (params.status) query.set("status", params.status);
    if (params.search) query.set("search", params.search);
    const qs = query.toString();
    return request<Application[]>(`/applications${qs ? `?${qs}` : ""}`);
  },

  get: (id: string) => request<ApplicationDetail>(`/applications/${id}`),

  create: (data: ApplicationInput) =>
    request<Application>("/applications", { method: "POST", body: json(data) }),

  update: (id: string, data: Partial<ApplicationInput>) =>
    request<Application>(`/applications/${id}`, { method: "PATCH", body: json(data) }),

  remove: (id: string) => request<void>(`/applications/${id}`, { method: "DELETE" }),

  addActivity: (appId: string, body: { type: ActivityType; summary: string }) =>
    request<Activity>(`/applications/${appId}/activities`, { method: "POST", body: json(body) }),

  removeActivity: (appId: string, activityId: string) =>
    request<void>(`/applications/${appId}/activities/${activityId}`, { method: "DELETE" }),

  listContacts: () => request<Contact[]>("/contacts"),

  createContact: (data: ContactInput) =>
    request<Contact>("/contacts", { method: "POST", body: json(data) }),

  removeContact: (id: string) => request<void>(`/contacts/${id}`, { method: "DELETE" }),
};

// Downloads the follow-up calendar file (needs the auth header, so it can't be a plain link)
export async function downloadCalendar() {
  const token = tokenStore.get();
  const res = await fetch("/api/applications/calendar.ics", {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error("Could not download the calendar file");

  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = "follow-ups.ics";
  link.click();
  URL.revokeObjectURL(url);
}
