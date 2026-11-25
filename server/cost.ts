// Prices and cost math. No Node APIs, so the online (in-browser) version can use it too.

export interface ModelPrice {
  /** Name shown in the model picker, e.g. "Sonnet 5.5". */
  label?: string;
  input: number;
  output: number;
  /** Prompt-cache reads and (5-minute) writes; default 0.1x and 1.25x of input. */
  cacheRead?: number;
  cacheWrite?: number;
}

/** `inputTokens` is the total input; the cache counts are the parts of it billed at cache rates. */
export function costUsd(pricing: Record<string, ModelPrice>, model: string, inputTokens: number, outputTokens: number, cacheReadTokens = 0, cacheWriteTokens = 0): number {
  const p = pricing[model];
  if (!p) return 0;
  const uncached = Math.max(0, inputTokens - cacheReadTokens - cacheWriteTokens);
  const read = p.cacheRead ?? p.input * 0.1;
  const write = p.cacheWrite ?? p.input * 1.25;
  return (uncached * p.input + cacheReadTokens * read + cacheWriteTokens * write + outputTokens * p.output) / 1_000_000;
}
