import eventDetailMock from "../mocks/event-detail.json";
import type { AuthUser } from "../store/auth";
import { useAuthStore } from "../store/auth";

import type { EventSummary } from "../features/events/types";

export interface ApiClientOptions {
  useMocks: boolean;
  apiBaseUrl: string;
  getToken(): string | null;
}

export interface EventSearchResult {
  events: EventSummary[];
  pagination: {
    page: number;
    totalPages: number;
  };
}

export interface AuthResult {
  token: string;
  user: AuthUser;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;

  constructor(status: number, body: ApiErrorBody) {
    super(body.error.message);
    this.name = "ApiError";
    this.status = status;
    this.code = body.error.code;
    this.details = body.error.details;
  }
}

export function createApiClient(options: ApiClientOptions) {
  async function request<T>(
    path: string,
    init?: RequestInit,
  ): Promise<T> {
    const token = options.getToken();
    const response = await fetch(`${options.apiBaseUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init?.headers,
      },
    });
    if (response.status === 401) {
      useAuthStore.getState().clearSession();
      if (window.location.pathname !== "/login" && window.location.pathname !== "/register") {
        window.location.assign("/login");
      }
    }
    if (!response.ok) {
      const body = (await response.json()) as ApiErrorBody;
      throw new ApiError(response.status, body);
    }
    return response.json() as Promise<T>;
  }

  return {
    auth: {
      async login(input: {
        email: string;
        password: string;
      }): Promise<AuthResult> {
        if (options.useMocks) {
          return {
            token: "mock-jwt",
            user: {
              id: "user-1",
              email: input.email,
              role: "USER",
            },
          };
        }
        return request<AuthResult>("/api/auth/login", {
          method: "POST",
          body: JSON.stringify(input),
        });
      },
      async register(input: {
        email: string;
        password: string;
      }): Promise<AuthResult> {
        if (options.useMocks) {
          return {
            token: "mock-jwt",
            user: {
              id: "user-1",
              email: input.email,
              role: "USER",
            },
          };
        }
        return request<AuthResult>("/api/auth/register", {
          method: "POST",
          body: JSON.stringify(input),
        });
      },
    },
    events: {
      async getDetail(id: string): Promise<EventSummary> {
        if (options.useMocks) {
          return eventDetailMock as EventSummary;
        }
        return request<EventSummary>(`/api/events/${id}`);
      },
      async search(filters: {
        name?: string;
        category?: string;
        venue?: string;
        dateFrom?: string;
        dateTo?: string;
        minPrice?: number;
        maxPrice?: number;
        page?: number;
      }): Promise<EventSearchResult> {
        if (options.useMocks) {
          return {
            events: [eventDetailMock as EventSummary],
            pagination: {
              page: 1,
              totalPages: 1,
            },
          };
        }
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined) {
            params.set(key, String(value));
          }
        });
        return request<EventSearchResult>(
          `/api/events/search?${params.toString()}`,
        );
      },
    },
  };
}

export const apiClient = createApiClient({
  useMocks: import.meta.env.VITE_USE_MOCKS === "true",
  apiBaseUrl: import.meta.env.VITE_API_URL ?? "http://localhost:3000",
  getToken: () => sessionStorage.getItem("venux-auth-token"),
});
