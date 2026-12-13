import type { RequestHandler } from "express";

export function healthController(
  service: () => Promise<{ status: "ok" }>,
): RequestHandler {
  return async (_request, response) => {
    const status = await service();
    response.status(200).json(status);
  };
}
