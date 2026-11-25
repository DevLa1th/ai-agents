import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A two-click confirmation: the first click arms the button, a second click
 * within a few seconds acts. Used instead of window.confirm, which embedded
 * pages (like the online version) are often not allowed to show.
 */
export function useConfirmClick(action: () => void, ms = 4000) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const click = useCallback(() => {
    clearTimeout(timer.current);
    if (armed) {
      setArmed(false);
      action();
      return;
    }
    setArmed(true);
    timer.current = window.setTimeout(() => setArmed(false), ms);
  }, [armed, action, ms]);
  return { armed, click };
}
