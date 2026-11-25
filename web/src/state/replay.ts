import { useCallback, useEffect, useRef, useState } from "react";
import type { RunEvent } from "@shared/types";

const MAX_GAP_MS = 2500;

/**
 * Plays a recorded run back through the same reducer. Long idle gaps (like
 * waiting minutes for an approval) are compressed so replays stay watchable.
 */
export function useReplay(dispatchEvents: (events: RunEvent[]) => void, reset: () => void) {
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(false);
  const [speed, setSpeedState] = useState(1);
  const [progress, setProgress] = useState(0);
  const st = useRef({ events: [] as RunEvent[], idx: 0, vNow: 0, lastReal: 0, speed: 1, playing: false, raf: 0 });

  const tick = useCallback(() => {
    const s = st.current;
    if (!s.playing) return;
    const real = performance.now();
    s.vNow += (real - s.lastReal) * s.speed;
    s.lastReal = real;
    const batch: RunEvent[] = [];
    while (s.idx < s.events.length && s.events[s.idx].ts <= s.vNow) batch.push(s.events[s.idx++]);
    if (batch.length) dispatchEvents(batch);
    setProgress(s.events.length ? s.idx / s.events.length : 1);
    if (s.idx >= s.events.length) {
      s.playing = false;
      setPlaying(false);
      return;
    }
    s.raf = requestAnimationFrame(tick);
  }, [dispatchEvents]);

  const start = useCallback(
    (raw: RunEvent[]) => {
      cancelAnimationFrame(st.current.raf);
      // Rewrite timestamps onto a compressed timeline.
      const events: RunEvent[] = [];
      let t = raw[0]?.ts ?? 0;
      raw.forEach((e, i) => {
        if (i > 0) t += Math.min(MAX_GAP_MS, Math.max(0, e.ts - raw[i - 1].ts));
        events.push({ ...e, ts: t });
      });
      reset();
      const s = st.current;
      Object.assign(s, { events, idx: 0, vNow: events[0]?.ts ?? 0, lastReal: performance.now(), playing: true });
      setActive(true);
      setPlaying(true);
      setProgress(0);
      s.raf = requestAnimationFrame(tick);
    },
    [reset, tick],
  );

  const setSpeed = useCallback((n: number) => {
    st.current.speed = n;
    setSpeedState(n);
  }, []);

  const togglePlay = useCallback(() => {
    const s = st.current;
    if (s.playing) {
      s.playing = false;
      cancelAnimationFrame(s.raf);
      setPlaying(false);
    } else if (s.idx < s.events.length) {
      s.playing = true;
      s.lastReal = performance.now();
      setPlaying(true);
      s.raf = requestAnimationFrame(tick);
    }
  }, [tick]);

  const exit = useCallback(() => {
    cancelAnimationFrame(st.current.raf);
    st.current.playing = false;
    setPlaying(false);
    setActive(false);
  }, []);

  useEffect(() => () => cancelAnimationFrame(st.current.raf), []);

  /** Virtual "now" for animations and timers during replay. */
  const now = useCallback(() => st.current.vNow, []);

  return { active, playing, speed, progress, start, setSpeed, togglePlay, exit, now };
}
