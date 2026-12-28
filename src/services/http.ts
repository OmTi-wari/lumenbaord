import { ServiceError, type ServiceErrorCode } from "./types";

export interface ApiErrorBody {
  code: string;
  message: string;
  retryable: boolean;
  requestId: string;
}

const KNOWN: ServiceErrorCode[] = [
  "offline",
  "timeout",
  "signed-out",
  "no-minutes",
  "invalid",
  "storage",
  "conflict",
  "forbidden",
  "not-found",
  "unavailable",
];

function isCode(value: string): value is ServiceErrorCode {
  return (KNOWN as string[]).includes(value);
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      credentials: "include",
      headers: {
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ServiceError("offline", "You are offline.");
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const data = text ? (JSON.parse(text) as unknown) : null;

  if (!response.ok) {
    const body = data as Partial<ApiErrorBody> | null;
    const code = body?.code && isCode(body.code) ? body.code : "storage";
    const requestId = body?.requestId ?? response.headers.get("x-request-id");
    throw new ServiceError(code, body?.message ?? "The request could not be completed.", {
      retryable: body?.retryable ?? true,
      ...(requestId ? { requestId } : {}),
    });
  }

  return data as T;
}
