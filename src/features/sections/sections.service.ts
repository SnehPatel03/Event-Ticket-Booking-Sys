import {
  createSection,
  findSections,
  type SectionInput,
} from "./sections.repository.js";

export const sectionService = {
  list: findSections,
  create: (input: SectionInput) => createSection(input),
};
