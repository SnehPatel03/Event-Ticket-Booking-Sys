import type { ReactNode } from "react";

import { Navigate } from "react-router-dom";

import { useAuthStore } from "../store/auth";

export function AdminRoute({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.user);
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== "ADMIN") {
    return <Navigate to="/events?notice=admins-only" replace />;
  }
  return children;
}
