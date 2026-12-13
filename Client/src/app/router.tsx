import { createBrowserRouter } from "react-router-dom";
import type { RouteObject } from "react-router-dom";

import { EventsPage } from "../features/events/EventsPage";
import { EventDetailPage } from "../features/events/EventDetailPage";
import { LoginPage } from "../features/auth/LoginPage";
import { RegisterPage } from "../features/auth/RegisterPage";
import { BookingWizard } from "../features/booking/BookingWizard";
import { ConfirmedPage } from "../features/tickets/ConfirmedPage";
import { MyBookingsPage } from "../features/tickets/MyBookingsPage";
import { VenueDevPage } from "../features/dev/VenueDevPage";
import { AdminPage } from "../features/admin/AdminPage";
import { UIShowcasePage } from "../features/dev/UIShowcasePage";
import LandingPage from "../features/landing/LandingPage";
import { MAX_TICKETS_PER_BOOKING } from "../lib/constants";
import { useAuthStore } from "../store/auth";

import { AdminRoute } from "./AdminRoute";
import { AppLayout } from "./AppLayout";
import { ProtectedRoute } from "./ProtectedRoute";

function protectedPage(content: React.ReactNode) {
  return (
    <ProtectedRoute>
      <AppLayout>{content}</AppLayout>
    </ProtectedRoute>
  );
}

function PublicLandingPage() {
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  return (
    <LandingPage
      isAdmin={Boolean(token && user?.role === "ADMIN")}
      maxTickets={MAX_TICKETS_PER_BOOKING}
    />
  );
}

const routes: RouteObject[] = [
  {
    path: "/",
    element: <PublicLandingPage />,
  },
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/register",
    element: <RegisterPage />,
  },
  {
    path: "/events",
    element: protectedPage(<EventsPage />),
  },
  {
    path: "/events/:eventId",
    element: protectedPage(<EventDetailPage />),
  },
  {
    path: "/events/:eventId/book",
    element: protectedPage(<BookingWizard />),
  },
  {
    path: "/bookings",
    element: protectedPage(<MyBookingsPage />),
  },
  {
    path: "/bookings/:bookingId/confirmed",
    element: protectedPage(<ConfirmedPage />),
  },
  {
    path: "/admin/*",
    element: (
      <AdminRoute>
        <AppLayout>
          <AdminPage />
        </AppLayout>
      </AdminRoute>
    ),
  },
  {
    path: "/dev/venue",
    element: <VenueDevPage />,
  },
  {
    path: "*",
    element: protectedPage(<EventsPage />),
  },
];

if (import.meta.env.DEV) {
  routes.unshift({ path: "/dev/ui", element: <UIShowcasePage /> });
}

export const router = createBrowserRouter(routes);
