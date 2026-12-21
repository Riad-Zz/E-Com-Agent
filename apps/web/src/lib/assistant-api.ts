import { getApiBaseUrl } from "@/lib/api-client";
import type { ProductVariant } from "@/types/domain";

export interface ChatApiRequest {
  message: string;
  session_id?: string;
  user_id?: string;
}

export interface ChatActionResult {
  success: boolean;
  action: string;
  product_id?: string | null;
  product_name?: string | null;
  variant_id?: string | null;
  color?: string | null;
  size?: string | null;
  quantity: number;
  reason?: string | null;
  message: string;
}

export interface ChatProductItem {
  id: string;
  slug: string;
  name: string;
  nameLocalized?: {
    ar: string;
    en: string;
  } | null;
  brand?: string | null;
  price: number;
  currency: string;
  image: string;
  stock: number;
  variants?: ProductVariant[];
}

export interface ChatApiResponse {
  response: string;
  products: ChatProductItem[];
  action?: ChatActionResult | null;
}

export class AssistantApiError extends Error {
  readonly status?: number;
  readonly isNetworkError: boolean;

  constructor(
    message: string,
    options?: { status?: number; isNetworkError?: boolean }
  ) {
    super(message);
    this.name = "AssistantApiError";
    this.status = options?.status;
    this.isNetworkError = options?.isNetworkError ?? false;
  }
}

export function getAssistantApiBaseUrl(): string {
  return getApiBaseUrl();
}

function extractErrorDetail(payload: unknown): string | null {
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

export async function sendAssistantMessage(
  message: string,
  options?: {
    signal?: AbortSignal;
    sessionId?: string;
    userId?: string | null;
  }
): Promise<ChatApiResponse> {
  const trimmed = message.trim();
  if (!trimmed) {
    throw new AssistantApiError("Message cannot be empty.");
  }

  const endpoint = `${getAssistantApiBaseUrl()}/chat`;
  let response: Response;

  const payload: ChatApiRequest = {
    message: trimmed,
    ...(options?.sessionId ? { session_id: options.sessionId } : {}),
    ...(options?.userId ? { user_id: options.userId } : {}),
  };

  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: options?.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new AssistantApiError(
      "Unable to reach the shopping assistant service. Please check that the API server is running.",
      { isNetworkError: true }
    );
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const detail = extractErrorDetail(data);
    throw new AssistantApiError(
      detail ?? `Assistant request failed with status ${response.status}.`,
      { status: response.status }
    );
  }

  if (
    !data ||
    typeof data !== "object" ||
    typeof (data as Partial<ChatApiResponse>).response !== "string"
  ) {
    throw new AssistantApiError("Received an invalid response from the assistant.");
  }

  const parsed = data as Partial<ChatApiResponse>;
  return {
    response: parsed.response!,
    products: Array.isArray(parsed.products) ? parsed.products : [],
    action: parsed.action ?? null,
  };
}
