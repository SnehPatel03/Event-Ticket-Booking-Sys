import type { ReactNode } from "react";

import { Navigate, useLocation } from "react-router-dom";

import { useAuthStore } from "../store/auth";

export function AdminRoute({ children }: { children: ReactNode }) {
  const location = useLocation();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  if (!token || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (user.role !== "ADMIN") {
    return <Navigate to="/events?notice=admins-only" replace />;
  }
  return children;
}
