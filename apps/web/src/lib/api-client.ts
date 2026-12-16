const DEFAULT_API_BASE_URL = "http://127.0.0.1:8000";
const DEFAULT_DEV_ADMIN_KEY = "dev-admin";

export class ApiRequestError extends Error {
  readonly status?: number;
  readonly isNetworkError: boolean;

  constructor(
    message: string,
    options?: { status?: number; isNetworkError?: boolean }
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.status = options?.status;
    this.isNetworkError = options?.isNetworkError ?? false;
  }
}

export function getApiBaseUrl(): string {
  const configured =
    process.env.API_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  return (configured || DEFAULT_API_BASE_URL).replace(/\/+$/, "");
}

export function getDevAdminKey(): string {
  return process.env.NEXT_PUBLIC_ADMIN_API_KEY?.trim() || DEFAULT_DEV_ADMIN_KEY;
}

function extractApiErrorDetail(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;

  if (typeof record.detail === "string" && record.detail.trim()) {
    return record.detail.trim();
  }

  if (Array.isArray(record.detail) && record.detail.length > 0) {
    const first = record.detail[0];
    if (
      first &&
      typeof first === "object" &&
      "msg" in first &&
      typeof (first as { msg?: unknown }).msg === "string"
    ) {
      return (first as { msg: string }).msg;
    }
  }

  if (typeof record.message === "string" && record.message.trim()) {
    return record.message.trim();
  }

  return null;
}

export async function apiFetch<T>(
  path: string,
  options?: RequestInit & { admin?: boolean }
): Promise<T> {
  const url = `${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const headers = new Headers(options?.headers);

  if (!headers.has("Content-Type") && options?.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (options?.admin) {
    headers.set("X-Admin-Key", getDevAdminKey());
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiRequestError(
      "Unable to reach the backend API service.",
      { isNetworkError: true }
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const detail = extractApiErrorDetail(payload);
    throw new ApiRequestError(
      detail ?? `API request failed with status ${response.status}.`,
      { status: response.status }
    );
  }

  return payload as T;
}

