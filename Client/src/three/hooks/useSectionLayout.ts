import { useMemo } from "react";

import type { EventSection, VenueType } from "../../features/events/types";
import {
  layoutVenue,
  type SectionArcGeometry,
  type VenueLayout,
} from "../../lib/venueGeometry";

/** Full venue layout for an event's sections (deterministic, memoised). */
export function useVenueLayout(
  sections: EventSection[],
  venueType: VenueType,
): VenueLayout {
  return useMemo(() => layoutVenue(venueType, sections), [sections, venueType]);
}

/** Layout geometry for a single section. */
export function useSectionLayout(
  sections: EventSection[],
  venueType: VenueType,
  sectionId: string | null,
): SectionArcGeometry | null {
  const layout = useVenueLayout(sections, venueType);
  return useMemo(
    () => (sectionId ? layout.sections.get(sectionId) ?? null : null),
    [layout, sectionId],
  );
}
