export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

/** Normalised error for every VenuX API response (mock and real). */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;

  constructor(status: number, body: ApiErrorBody) {
    super(body.error.message);
    this.name = "ApiError";
    this.status = status;
    this.code = body.error.code;
    this.details = body.error.details;
  }
}

export function createApiError(
  status: number,
  code: string,
  message: string,
  details?: unknown,
): ApiError {
  return new ApiError(status, { error: { code, message, details } });
}
