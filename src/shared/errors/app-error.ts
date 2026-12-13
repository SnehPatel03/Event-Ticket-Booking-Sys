export interface AppError extends Error {
  statusCode: number;
  code: string;
  details: unknown;
}

export function createAppError(
  statusCode: number,
  message: string,
  code: string,
  details: unknown = {},
): AppError {
  return Object.assign(new Error(message), {
    name: "AppError",
    statusCode,
    code,
    details,
  });
}

export function isAppError(error: unknown): error is AppError {
  return (
    error instanceof Error &&
    error.name === "AppError" &&
    "statusCode" in error &&
    typeof error.statusCode === "number" &&
    "code" in error &&
    typeof error.code === "string"
    && "details" in error
  );
}
