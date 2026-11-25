import { useSyncExternalStore } from "react";
import type { AgentId } from "@shared/types";

// Headshots of the 3D characters, shown in the agent cards and chat so the
// whole UI matches the office. Kept free of three.js so the main bundle stays
// small; the 3D office renders them (see three/portraitRender.ts).

let portraits: Partial<Record<AgentId, string>> = {};
const listeners = new Set<() => void>();

export function setPortraits(next: Partial<Record<AgentId, string>>) {
  portraits = next;
  listeners.forEach((l) => l());
}

export function clearPortraits() {
  setPortraits({});
}

export function usePortrait(id: string): string | undefined {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => portraits[id as AgentId],
  );
}
