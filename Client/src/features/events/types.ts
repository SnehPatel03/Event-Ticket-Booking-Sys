export type VenueType = "STADIUM" | "AUDITORIUM" | "THEATRE";

export type SeatingMode = "GENERAL_ADMISSION" | "ASSIGNED";

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface EventSection {
  id: string;
  name: string;
  order: number;
  cameraPosition: Vec3;
  cameraTarget: Vec3;
  priceFrom: number;
}

export interface EventSummary {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  seatingMode: SeatingMode;
  imageUrl: string;
  venueDetails: {
    id: string;
    name: string;
    city: string;
    address: string;
    venueType: VenueType;
  };
  layout: {
    modelUrl: string | null;
  };
  sections: EventSection[];
  published?: boolean;
  archived?: boolean;
}

export interface EventListResult {
  events: EventSummary[];
}
