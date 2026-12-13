import { createBrowserRouter } from "react-router-dom";

import { EventsPage } from "../features/events/EventsPage";
import { EventDetailPage } from "../features/events/EventDetailPage";
import { BookingWizardPage } from "../features/booking/BookingWizardPage";
import { LoginPage } from "../features/auth/LoginPage";
import { RegisterPage } from "../features/auth/RegisterPage";
import { VenuePreviewPage } from "../features/dev/VenuePreviewPage";
import { BookingConfirmationPage } from "../features/tickets/BookingConfirmationPage";
import { MyBookingsPage } from "../features/tickets/MyBookingsPage";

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

export const router = createBrowserRouter([
  {
    path: "/",
    element: protectedPage(<EventsPage />),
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
    element: protectedPage(<BookingWizardPage />),
  },
  {
    path: "/bookings",
    element: protectedPage(<MyBookingsPage />),
  },
  {
    path: "/my-bookings",
    element: protectedPage(<MyBookingsPage />),
  },
  {
    path: "/bookings/:bookingId/confirmed",
    element: protectedPage(<BookingConfirmationPage />),
  },
  {
    path: "/dev/venue",
    element: (
      <AppLayout>
        <VenuePreviewPage />
      </AppLayout>
    ),
  },
  {
    path: "/admin",
    element: (
      <AdminRoute>
        <AppLayout>
          <div>Admin page</div>
        </AppLayout>
      </AdminRoute>
    ),
  },
  {
    path: "*",
    element: protectedPage(<EventsPage />),
  },
]);
