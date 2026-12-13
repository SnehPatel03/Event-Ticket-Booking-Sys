import { createBrowserRouter } from "react-router-dom";

import { EventsPage } from "../features/events/EventsPage";
import { LoginPage } from "../features/auth/LoginPage";
import { RegisterPage } from "../features/auth/RegisterPage";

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
    element: protectedPage(<div>Event detail page</div>),
  },
  {
    path: "/bookings",
    element: protectedPage(<div>My bookings page</div>),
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
