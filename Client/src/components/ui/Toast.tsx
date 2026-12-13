import { useEffect } from "react";

export function Toast({
  message,
  onClose,
}: {
  message: string;
  onClose(): void;
}) {
  useEffect(() => {
    const timeout = window.setTimeout(onClose, 3000);
    return () => window.clearTimeout(timeout);
  }, [onClose]);

  return (
    <div
      role="status"
      className="fixed right-4 top-4 z-50 rounded-xl bg-teal-400 px-4 py-3 text-sm font-semibold text-navy-950 shadow-soft-glow"
    >
      {message}
    </div>
  );
}
