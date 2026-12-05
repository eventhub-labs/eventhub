import type { ApiErrorBody, ErrorCode } from "@/types/api";

const API_URL = import.meta.env.VITE_API_URL;

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface HttpRequestOptions {
  method?: HttpMethod;
  /** Sent as JSON. */
  body?: unknown;
  accessToken?: string;
}

/** The server answered with a non-2xx status. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode | null;
  /** Field name → message; only filled for VALIDATION_ERROR responses. */
  readonly fieldErrors: Record<string, string>;

  constructor(status: number, body: ApiErrorBody | null) {
    super(
      body && "message" in body
        ? body.message
        : `Request failed with status ${status}`,
    );
    this.name = "ApiError";
    this.status = status;
    this.code = body?.code ?? null;
    this.fieldErrors = body && "errors" in body ? body.errors : {};
  }
}

/** The request never got a response (offline, server down, blocked by CORS). */
export class NetworkError extends Error {
  constructor(cause: unknown) {
    super("Network request failed", { cause });
    this.name = "NetworkError";
  }
}

// No auth logic here: public endpoints use this directly, protected ones go through apiRequest().
export async function httpRequest<T>(
  path: string,
  { method = "GET", body, accessToken }: HttpRequestOptions = {},
): Promise<T> {
  const headers = new Headers();
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      // The API is on another origin; without this the browser neither stores
      // nor sends the httpOnly refresh cookie.
      credentials: "include",
    });
  } catch (error) {
    throw new NetworkError(error);
  }

  if (!response.ok) {
    throw new ApiError(response.status, await readErrorBody(response));
  }
  if (response.status === 204) {
    // Callers of no-content endpoints type T as void.
    return undefined as T;
  }
  return (await response.json()) as T;
}

async function readErrorBody(response: Response): Promise<ApiErrorBody | null> {
  try {
    const body: unknown = await response.json();
    return isApiErrorBody(body) ? body : null;
  } catch {
    return null;
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    typeof value.code === "string"
  );
}
