const API = "/api/v1";

export type AccountProfile = {
  firstName: string;
  middleName: string | null;
  lastName: string;
  phoneNumber: string;
  alternativePhone: string | null;
  countryCode: string;
  county: string | null;
  city: string | null;
  physicalAddress: string | null;
  postalAddress: string | null;
  occupation: string | null;
  preferredContactMethod: "email" | "phone";
  profilePhotoUrl: string | null;
};

export type AccountUser = {
  id: string;
  fullName: string;
  email: string;
  status: string;
  profile: AccountProfile | null;
  organizations: Array<{
    id: string;
    displayName: string;
    category: string;
    status: string;
    membership: { id: string; status: string; createdAt: string; joinedAt: string | null };
    roles: Array<{ key: string; name: string }>;
  }>;
  applicationEntitlements?: {
    assetpassApp: { active: boolean; grantedAt: string | null };
    marketplace: { active: boolean; grantedAt: string | null };
  };
};

type LoginPayload = { accessToken: string; user: AccountUser };
export type AccountSession = { id: string; createdAt: string; expiresAt: string; lastUsedAt: string | null; sourceIp: string | null; userAgent: string | null; isCurrent: boolean };
type RefreshPayload = { accessToken: string };
type ProfileInput = {
  firstName: string;
  middleName: string | null;
  lastName: string;
  phoneNumber: string;
  alternativePhone: string | null;
  countryCode: string;
  countryName?: string;
  county: string | null;
  city: string | null;
  physicalAddress: string | null;
  postalAddress: string | null;
  occupation: string | null;
  preferredContactMethod: "email" | "phone";
};

let accessToken: string | null = null;
let csrfToken: string | null = null;
let refreshInFlight: Promise<string | null> | null = null;
let restoreInFlight: Promise<AccountUser | null> | null = null;

async function payload<T>(response: Response): Promise<T | null> {
  return response.json().catch(() => null) as Promise<T | null>;
}

function errorMessage(value: unknown, fallback: string): string {
  if (value && typeof value === "object" && "message" in value) {
    const message = (value as { message?: unknown }).message;
    if (typeof message === "string") return message;
    if (Array.isArray(message) && message.every((item) => typeof item === "string")) return message.join(", ");
  }
  return fallback;
}

function clearSession() {
  accessToken = null;
  csrfToken = null;
}

async function bootstrapCsrf(): Promise<string> {
  const response = await fetch(`${API}/auth/csrf`, {
    method: "GET", credentials: "include", cache: "no-store",
    headers: { Accept: "application/json" },
  });
  const result = await payload<{ csrfToken?: string; message?: unknown }>(response);
  if (!response.ok || typeof result?.csrfToken !== "string") {
    throw new Error(errorMessage(result, "Unable to establish a secure account session."));
  }
  csrfToken = result.csrfToken;
  return csrfToken;
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;
  const operation = (async () => {
    let token = csrfToken ?? await bootstrapCsrf();
    const send = () => fetch(`${API}/auth/refresh`, {
      method: "POST", credentials: "include", cache: "no-store",
      headers: { Accept: "application/json", "X-CSRF-Token": token },
    });
    let response = await send();
    if (response.status === 403) {
      const body = await payload<{ message?: unknown }>(response.clone());
      if (body?.message === "Invalid CSRF token.") {
        token = await bootstrapCsrf();
        response = await send();
      }
    }
    const result = await payload<RefreshPayload>(response);
    if (!response.ok || typeof result?.accessToken !== "string") {
      clearSession();
      return null;
    }
    accessToken = result.accessToken;
    return accessToken;
  })();
  refreshInFlight = operation;
  try { return await operation; }
  finally { if (refreshInFlight === operation) refreshInFlight = null; }
}

export async function login(email: string, password: string): Promise<AccountUser> {
  const response = await fetch(`${API}/auth/login`, {
    method: "POST", credentials: "include", cache: "no-store",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const result = await payload<LoginPayload & { message?: unknown }>(response);
  if (!response.ok || typeof result?.accessToken !== "string" || !result.user?.id) {
    throw new Error(errorMessage(result, "Unable to sign in. Check your credentials and try again."));
  }
  accessToken = result.accessToken;
  try { await bootstrapCsrf(); }
  catch (error) { clearSession(); throw error; }
  return result.user;
}

export async function restoreSession(): Promise<AccountUser | null> {
  if (restoreInFlight) return restoreInFlight;
  const operation = (async () => {
    await bootstrapCsrf();
    const token = await refreshAccessToken();
    if (!token) return null;
    const response = await fetch(`${API}/auth/me`, {
      method: "GET", credentials: "include", cache: "no-store",
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    });
    const user = await payload<AccountUser>(response);
    if (!response.ok || !user?.id) { clearSession(); return null; }
    return user;
  })();
  restoreInFlight = operation;
  try { return await operation; }
  finally { if (restoreInFlight === operation) restoreInFlight = null; }
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method ?? "GET").toUpperCase();
  const csrfRequired = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
  let token = csrfRequired ? csrfToken ?? await bootstrapCsrf() : csrfToken;
  const send = (bearer: string | null) => {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    if (bearer) headers.set("Authorization", `Bearer ${bearer}`);
    if (token) headers.set("X-CSRF-Token", token);
    return fetch(`${API}${path.startsWith("/") ? path : `/${path}`}`, {
      ...init, headers, credentials: "include", cache: "no-store",
    });
  };
  let response = await send(accessToken);
  if (csrfRequired && response.status === 403) {
    const body = await payload<{ message?: unknown }>(response.clone());
    if (body?.message === "Invalid CSRF token.") {
      token = await bootstrapCsrf();
      response = await send(accessToken);
    }
  }
  if (response.status === 401 && accessToken) {
    const refreshed = await refreshAccessToken();
    if (refreshed) response = await send(refreshed);
  }
  return response;
}

export async function updateProfile(input: ProfileInput): Promise<AccountUser> {
  const response = await apiFetch("/auth/profile", {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
  });
  const result = await payload<{ message?: unknown }>(response);
  if (!response.ok) throw new Error(errorMessage(result, "Unable to update your profile."));
  const refreshed = await restoreSession();
  if (!refreshed) throw new Error("Your session expired. Sign in again.");
  return refreshed;
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  const response = await apiFetch("/auth/change-password", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  const result = await payload<{ message?: unknown }>(response);
  if (!response.ok) throw new Error(errorMessage(result, "Unable to change your password."));
  clearSession();
}

export async function logoutAll(): Promise<void> {
  const response = await apiFetch("/auth/logout-all", { method: "POST" });
  if (!response.ok && response.status !== 401) {
    const result = await payload<{ message?: unknown }>(response);
    throw new Error(errorMessage(result, "Unable to sign out all sessions."));
  }
  clearSession();
}

export async function logout(): Promise<void> {
  const response = await apiFetch("/auth/logout", { method: "POST" });
  if (!response.ok && response.status !== 401) {
    const result = await payload<{ message?: unknown }>(response);
    throw new Error(errorMessage(result, "Unable to sign out."));
  }
  clearSession();
}

export async function requestPasswordReset(email: string): Promise<string> {
  const response = await fetch(`${API}/auth/password-reset/request`, {
    method: "POST", credentials: "include", cache: "no-store",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email }),
  });
  const result = await payload<{ message?: string }>(response);
  if (!response.ok) throw new Error(errorMessage(result, "Unable to request password reset."));
  return result?.message ?? "If an account exists for that email address, instructions will be sent shortly.";
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  const response = await fetch(`${API}/auth/password-reset/confirm`, {
    method: "POST", credentials: "include", cache: "no-store",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ token, newPassword }),
  });
  const result = await payload<{ message?: unknown }>(response);
  if (!response.ok) throw new Error(errorMessage(result, "This reset link is invalid or has expired."));
  clearSession();
}

export async function listSessions(): Promise<AccountSession[]> {
  const response = await apiFetch("/auth/sessions");
  const result = await payload<AccountSession[] & { message?: unknown }>(response);
  if (!response.ok || !Array.isArray(result)) {
    throw new Error(errorMessage(result, "Unable to load active sessions."));
  }
  return result;
}

export async function revokeSession(sessionId: string, isCurrent: boolean): Promise<void> {
  const response = await apiFetch(`/auth/sessions/${encodeURIComponent(sessionId)}`, { method: "DELETE" });
  const result = await payload<{ message?: unknown }>(response);
  if (!response.ok) throw new Error(errorMessage(result, "Unable to revoke this session."));
  if (isCurrent) clearSession();
}
