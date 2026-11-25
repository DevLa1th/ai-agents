import { useEffect, useState } from "react";

/** Re-render every `ms` while `enabled` (for live timers). */
export function useTicker(ms: number, enabled = true) {
  const [, set] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const t = window.setInterval(() => set((n) => n + 1), ms);
    return () => clearInterval(t);
  }, [ms, enabled]);
}
