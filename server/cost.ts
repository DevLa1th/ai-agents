// Prices and cost math. No Node APIs, so the online (in-browser) version can use it too.

export interface ModelPrice {
  /** Name shown in the model picker, e.g. "Sonnet 5.5". */
  label?: string;
  input: number;
  output: number;
  /** Prompt-cache reads and (5-minute) writes; default 0.1x and 1.25x of input. */
  cacheRead?: number;
  cacheWrite?: number;
  /**
   * Higher prices once one request's prompt is longer than `aboveTokens`
   * (Claude Haiku 5.5 charges more past 100K). Cache rates scale with input.
   */
  longPrompt?: { aboveTokens: number; input: number; output: number };
}

/** `inputTokens` is the total input; the cache counts are the parts of it billed at cache rates. */
export function costUsd(pricing: Record<string, ModelPrice>, model: string, inputTokens: number, outputTokens: number, cacheReadTokens = 0, cacheWriteTokens = 0): number {
  const base = pricing[model];
  if (!base) return 0;
  const long = base.longPrompt && inputTokens > base.longPrompt.aboveTokens ? base.longPrompt : undefined;
  const scale = long ? long.input / base.input : 1;
  const p = { input: long?.input ?? base.input, output: long?.output ?? base.output };
  const uncached = Math.max(0, inputTokens - cacheReadTokens - cacheWriteTokens);
  const read = (base.cacheRead ?? base.input * 0.1) * scale;
  const write = (base.cacheWrite ?? base.input * 1.25) * scale;
  return (uncached * p.input + cacheReadTokens * read + cacheWriteTokens * write + outputTokens * p.output) / 1_000_000;
}
