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
  minAzimuthAngle?: number;
  maxAzimuthAngle?: number;
}

const SCENES: Record<VenueType, ComponentType<VenueSceneProps>> = {
  STADIUM: StadiumScene,
  AUDITORIUM: AuditoriumScene,
  THEATRE: TheatreScene,
};

const OVERVIEW_LIMITS: Record<VenueType, ControlsLimits> = {
  STADIUM: { minPolarAngle: 0.45, maxPolarAngle: 1.35, minDistance: 30, maxDistance: 95 },
  AUDITORIUM: {
    minPolarAngle: 0.98,
    maxPolarAngle: 1.46,
    minDistance: 18,
    maxDistance: 34,
    minAzimuthAngle: -0.32,
    maxAzimuthAngle: 0.32,
  },
  THEATRE: { minPolarAngle: 0.5, maxPolarAngle: 1.4, minDistance: 12, maxDistance: 38 },
};

const SECTION_LIMITS: ControlsLimits = {
  minPolarAngle: 0.35,
  maxPolarAngle: 1.45,
  minDistance: 6,
  maxDistance: 45,
};

const AUDITORIUM_SECTION_LIMITS: ControlsLimits = {
  minPolarAngle: 0.82,
  maxPolarAngle: 1.46,
  minDistance: 20,
  maxDistance: 38,
  minAzimuthAngle: -0.78,
  maxAzimuthAngle: 0.78,
};

/** The stadium is the fallback scene for unknown venue types. */
export function getSceneForVenueType(venueType: VenueType): ComponentType<VenueSceneProps> {
  return SCENES[venueType] ?? StadiumScene;
}

export function getControlsLimits(venueType: VenueType, level: "OVERVIEW" | "SECTION"): ControlsLimits {
  if (venueType === "AUDITORIUM" && level === "SECTION") return AUDITORIUM_SECTION_LIMITS;
  return level === "OVERVIEW" ? OVERVIEW_LIMITS[venueType] ?? OVERVIEW_LIMITS.STADIUM : SECTION_LIMITS;
}

export function getOverviewCamera(venueType: VenueType) {
  return overviewCamera(venueType);
}
