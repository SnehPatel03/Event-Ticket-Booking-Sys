export interface EventSummary {
  id: string;
  eventCode: string;
  name: string;
  category: string;
  dateTime: string;
  venue: string;
  ticketPrice: number;
  seatsAvailable: number;
  seatingMode: "GENERAL_ADMISSION" | "ASSIGNED";
  venueDetails: {
    id: string;
    name: string;
  };
  layout: {
    modelUrl: string;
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
