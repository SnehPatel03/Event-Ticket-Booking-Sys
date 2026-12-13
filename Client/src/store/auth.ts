import { create } from "zustand";

export type UserRole = "USER" | "ADMIN";

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

interface AuthSession {
  token: string;
  user: AuthUser;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  setSession(session: AuthSession): void;
  clearSession(): void;
}

const storageKey = "venux-auth";

function readSession(): AuthSession | null {
  try {
    const value = sessionStorage.getItem(storageKey);
    return value ? (JSON.parse(value) as AuthSession) : null;
  } catch {
    sessionStorage.removeItem(storageKey);
    return null;
  }
}

const initialSession = readSession();

export const useAuthStore = create<AuthState>((set) => ({
  token: initialSession?.token ?? null,
  user: initialSession?.user ?? null,
  setSession(session) {
    sessionStorage.setItem(storageKey, JSON.stringify(session));
    sessionStorage.setItem("venux-auth-token", session.token);
    set(session);
  },
  clearSession() {
    sessionStorage.removeItem(storageKey);
    sessionStorage.removeItem("venux-auth-token");
    set({ token: null, user: null });
  },
}));
