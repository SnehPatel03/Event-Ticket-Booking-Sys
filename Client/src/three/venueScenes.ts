import type { ComponentType } from "react";

import { AuditoriumScene } from "./scenes/AuditoriumScene";
import { StadiumScene } from "./scenes/StadiumScene";
import { TheatreScene } from "./scenes/TheatreScene";
import { getSceneForVenueType } from "./venueSceneRegistry";

export function getSceneComponent(venueType?: string | null): ComponentType {
  const type = getSceneForVenueType(venueType);
  if (type === "THEATRE") return TheatreScene;
  if (type === "AUDITORIUM") return AuditoriumScene;
  return StadiumScene;
}
