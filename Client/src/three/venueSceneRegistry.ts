export type VenueType = "STADIUM" | "AUDITORIUM" | "THEATRE";

export function getSceneForVenueType(venueType?: string | null): VenueType {
  const normalized = venueType?.trim().toUpperCase();
  if (normalized?.includes("THEATRE") || normalized?.includes("THEATER")) {
    return "THEATRE";
  }
  if (normalized?.includes("AUDITORIUM") || normalized?.includes("CONFERENCE")) {
    return "AUDITORIUM";
  }
  return "STADIUM";
}

export function inferVenueType(
  venueType: string | null | undefined,
  category: string | null | undefined,
): VenueType {
  if (venueType) return getSceneForVenueType(venueType);
  return getSceneForVenueType(category);
}
