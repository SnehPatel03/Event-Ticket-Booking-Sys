export interface EventSummary {
  id: string;
  eventCode: string;
  name: string;
  description?: string | null;
  category: string;
  dateTime: string;
  venue: string;
  ticketPrice: number;
  seatsAvailable: number;
  totalSeats?: number;
  imageUrl?: string | null;
  seatingMode: "GENERAL_ADMISSION" | "ASSIGNED";
  venueDetails: {
    id?: string;
    name: string;
    address?: string;
    city?: string;
    country?: string;
    venueType?: string;
  };
  layout: {
    modelUrl: string;
    cameraPosition?: unknown;
    cameraTarget?: unknown;
  };
  sections: Array<{
    id: string;
    name: string;
    order: number;
    cameraPosition: unknown;
    cameraTarget: unknown;
    priceFrom: number;
  }>;
}
