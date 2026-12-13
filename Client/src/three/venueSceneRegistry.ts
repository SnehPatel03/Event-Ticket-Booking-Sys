import type { ComponentType } from "react";

import type { EventSection, VenueType } from "../features/events/types";
import { overviewCamera } from "../lib/venueGeometry";
import { StadiumScene } from "./scenes/StadiumScene";
import { AuditoriumScene } from "./scenes/AuditoriumScene";
import { TheatreScene } from "./scenes/TheatreScene";

export interface VenueSceneProps {
  sections: EventSection[];
  venueType: VenueType;
  mode: "backdrop" | "picker";
  selectedSectionId: string | null;
  onSelectSection: (sectionId: string) => void;
  showLabels: boolean;
}

export interface ControlsLimits {
  minPolarAngle: number;
  maxPolarAngle: number;
  minDistance: number;
  maxDistance: number;
}

const SCENES: Record<VenueType, ComponentType<VenueSceneProps>> = {
  STADIUM: StadiumScene,
  AUDITORIUM: AuditoriumScene,
  THEATRE: TheatreScene,
};

const OVERVIEW_LIMITS: Record<VenueType, ControlsLimits> = {
  STADIUM: { minPolarAngle: 0.45, maxPolarAngle: 1.35, minDistance: 30, maxDistance: 95 },
  AUDITORIUM: { minPolarAngle: 0.5, maxPolarAngle: 1.4, minDistance: 14, maxDistance: 42 },
  THEATRE: { minPolarAngle: 0.5, maxPolarAngle: 1.4, minDistance: 12, maxDistance: 38 },
};

const SECTION_LIMITS: ControlsLimits = {
  minPolarAngle: 0.35,
  maxPolarAngle: 1.45,
  minDistance: 6,
  maxDistance: 45,
};

/** The stadium is the fallback scene for unknown venue types. */
export function getSceneForVenueType(venueType: VenueType): ComponentType<VenueSceneProps> {
  return SCENES[venueType] ?? StadiumScene;
}

export function getControlsLimits(venueType: VenueType, level: "OVERVIEW" | "SECTION"): ControlsLimits {
  return level === "OVERVIEW" ? OVERVIEW_LIMITS[venueType] ?? OVERVIEW_LIMITS.STADIUM : SECTION_LIMITS;
}

export function getOverviewCamera(venueType: VenueType) {
  return overviewCamera(venueType);
}
