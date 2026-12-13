import type { RequestHandler } from "express";

import { getPathParam } from "../../shared/http.js";

interface SectionService {
  list(layoutId: string): Promise<unknown>;
  create(input: unknown): Promise<unknown>;
}

export function listSectionsController(
  service: SectionService,
): RequestHandler {
  return async (request, response) => {
    const sections = await service.list(
      getPathParam(request.params.layoutId),
    );
    response.status(200).json({ sections });
  };
}

export function createSectionController(
  service: SectionService,
): RequestHandler {
  return async (request, response) => {
    const section = await service.create({
      ...request.body,
      layoutId: getPathParam(request.params.layoutId),
    });
    response.status(201).json({ section });
  };
}
