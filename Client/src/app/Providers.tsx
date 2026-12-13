import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { Toast } from "../components/ui/Toast";

interface ToastContextValue {
  showToast(message: string): void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside AppProviders");
  return context;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const queryClient = useMemo(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
      }),
    [],
  );
  const showToast = useCallback((nextMessage: string) => setMessage(nextMessage), []);
  const toastValue = useMemo(() => ({ showToast }), [showToast]);

  return (
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider value={toastValue}>
        {children}
        {message && <Toast message={message} onClose={() => setMessage(null)} />}
      </ToastContext.Provider>
    </QueryClientProvider>
  );
}
