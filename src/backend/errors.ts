export type ApiErrorCode =
  | "offline"
  | "timeout"
  | "signed-out"
  | "no-minutes"
  | "invalid"
  | "storage"
  | "conflict"
  | "forbidden"
  | "not-found"
  | "unavailable";

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
  retryable: boolean;
  requestId: string;
}

const STATUS: Record<ApiErrorCode, number> = {
  offline: 503,
  timeout: 504,
  "signed-out": 401,
  "no-minutes": 402,
  invalid: 400,
  storage: 500,
  conflict: 409,
  forbidden: 403,
  "not-found": 404,
  unavailable: 503,
};

const RETRYABLE: Record<ApiErrorCode, boolean> = {
  offline: true,
  timeout: true,
  "signed-out": false,
  "no-minutes": false,
  invalid: false,
  storage: true,
  conflict: true,
  forbidden: false,
  "not-found": false,
  unavailable: true,
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly retryable: boolean;

  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = STATUS[code];
    this.retryable = RETRYABLE[code];
  }
}

export function errorBody(error: ApiError, requestId: string): ApiErrorBody {
  return {
    code: error.code,
    message: error.message,
    retryable: error.retryable,
    requestId,
  };
}

export function jsonError(error: ApiError, requestId: string): Response {
  return Response.json(errorBody(error, requestId), {
    status: error.status,
    headers: { "x-request-id": requestId },
  });
}
