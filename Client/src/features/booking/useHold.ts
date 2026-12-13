import { useQuery } from "@tanstack/react-query";

import { apiClient } from "../../api/client";

export function useHold(eventId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["holds", eventId],
    queryFn: () => apiClient.holds.getMine(eventId),
    enabled: Boolean(eventId && enabled),
    refetchOnWindowFocus: true,
  });
}
