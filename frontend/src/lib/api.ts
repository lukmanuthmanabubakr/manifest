const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5902";
const API_KEY = import.meta.env.VITE_API_KEY ?? "";

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (API_KEY) headers.set("X-API-Key", API_KEY);
  // Who is acting, so the audit trail can name them.
  try {
    const reviewer = localStorage.getItem("manifest.reviewer");
    if (reviewer) headers.set("X-Reviewer", reviewer);
  } catch {
    // Storage can be blocked, then the backend uses its default name.
  }
  // A FormData body sets its own content type, so only set it for JSON.
  if (init.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      body?.error?.code ?? "UNKNOWN",
      body?.error?.message ?? res.statusText,
    );
  }
  return res.json() as Promise<T>;
}
