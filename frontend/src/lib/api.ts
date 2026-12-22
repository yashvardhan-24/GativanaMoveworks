import { siteConfig } from "./site-config";
import { getSupabaseBrowserClient } from "./supabase";

export interface ServiceItem {
  id: string;
  slug: string;
  name: string;
  short_label: string;
  summary: string;
  description: string;
  enabled: boolean;
  sort_order: number;
}

export interface LocationItem {
  id: string;
  city: string;
  state: string;
  region: string;
  serviceable: string;
}

export interface ReviewItem {
  id: string;
  display_name: string;
  rating: number;
  body: string;
  published_at: string | null;
}

export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    fields?: Array<{ field: string; message: string }>;
  };
  request_id?: string;
}

export class ApiClientError extends Error {
  status: number;
  fields: Array<{ field: string; message: string }>;
  requestId?: string;

  constructor(
    status: number,
    message: string,
    fields: Array<{ field: string; message: string }> = [],
    requestId?: string
  ) {
    super(message);
    this.status = status;
    this.fields = fields;
    this.requestId = requestId;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = `${siteConfig.apiBaseUrl}${path}`;
  let authHeader: Record<string, string> = {};

  if (typeof window !== "undefined" && siteConfig.authMode === "supabase") {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (token) {
        authHeader = { Authorization: `Bearer ${token}` };
      }
    }
  }

  const response = await fetch(url, {
    ...init,
    credentials: "include",
    headers: {
      ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...authHeader,
      ...(init.headers || {}),
    },
  });

  if (!response.ok) {
    let payload: ApiErrorPayload | null = null;
    try {
      payload = (await response.json()) as ApiErrorPayload;
    } catch {
      payload = null;
    }
    throw new ApiClientError(
      response.status,
      payload?.error?.message || `Request failed (${response.status}).`,
      payload?.error?.fields || [],
      payload?.request_id
    );
  }

  return (await response.json()) as T;
}

export function formatInrFromPaise(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(paise / 100);
}
