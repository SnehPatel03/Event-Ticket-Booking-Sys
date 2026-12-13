import type { ApiSeat } from "../api/client";
import type { EventSummary } from "../features/events/types";
import type { VenueType } from "./venueSceneRegistry";

export type VenueSection = EventSummary["sections"][number];
export type VenueViewLevel = "OVERVIEW" | "SECTION" | "SEAT";
export type VenueCanvasMode = "backdrop" | "picker";

export interface VenueCanvasProps {
  venueType: VenueType;
  sections: VenueSection[];
  selectedSectionId?: string | null;
  onSelectSection?(sectionId: string): void;
  seats?: ApiSeat[];
  selectedSeatIds?: string[];
  focusedSeatId?: string | null;
  onToggleSeat?(seat: ApiSeat): void;
  onFocusSeat?(seat: ApiSeat): void;
  viewLevel?: VenueViewLevel;
  className?: string;
  modelUrl?: string | null;
  mode?: VenueCanvasMode;
}
