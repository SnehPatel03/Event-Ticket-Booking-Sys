import type { VenueType } from "../venueSceneRegistry";

export interface SectionInput {
  id: string;
  name: string;
  order: number;
}

export interface SectionPosition extends SectionInput {
  position: [number, number, number];
  rotation: number;
  radius: number;
}

export function useSectionLayout(
  sections: SectionInput[],
  venueType: VenueType,
): SectionPosition[] {
  const ordered = [...sections].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  if (venueType === "AUDITORIUM") {
    const columns = Math.max(1, Math.ceil(Math.sqrt(ordered.length)));
    return ordered.map((section, index) => {
      const row = Math.floor(index / columns);
      const column = index % columns;
      return {
        ...section,
        position: [(column - (columns - 1) / 2) * 5, 1 + row * 1.25, -row * 2] as [number, number, number],
        rotation: 0,
        radius: 2.1,
      };
    });
  }

  return ordered.map((section, index) => {
    const angle = (index / Math.max(ordered.length, 1)) * Math.PI * 2 - Math.PI / 2;
    const radius = venueType === "STADIUM" ? 11 : 7.5;
    return {
      ...section,
      position: [Math.cos(angle) * radius, venueType === "THEATRE" ? 1.1 : 2, Math.sin(angle) * radius] as [number, number, number],
      rotation: angle + Math.PI / 2,
      radius: 2.6,
    };
  });
}
