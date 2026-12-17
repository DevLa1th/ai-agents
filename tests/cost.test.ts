import { describe, expect, it } from "vitest";
import { costUsd, type ModelPrice } from "../server/cost";

// The budget pause depends on this number, so it is checked against hand-worked values.

const pricing: Record<string, ModelPrice> = {
  sonnet: { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  plain: { input: 4, output: 20 },
  haiku: { input: 0.1, output: 0.5, longPrompt: { aboveTokens: 100_000, input: 0.5, output: 2.5 } },
};

describe("costUsd", () => {
  it("is 0 for a model with no price", () => {
    expect(costUsd(pricing, "unknown", 1_000_000, 1_000_000)).toBe(0);
  });

  it("charges input and output per million tokens", () => {
    expect(costUsd(pricing, "sonnet", 1_000_000, 100_000)).toBeCloseTo(2 + 1, 10);
  });

  it("bills cached tokens at the cache rates", () => {
    // 1M input of which 600K read from cache and 200K written to it.
    const expected = (200_000 * 2 + 600_000 * 0.1 + 200_000 * 2.5) / 1_000_000;
    expect(costUsd(pricing, "sonnet", 1_000_000, 0, 600_000, 200_000)).toBeCloseTo(expected, 10);
  });

  it("defaults cache rates to 0.1x and 1.25x of input", () => {
    expect(costUsd(pricing, "plain", 1_000_000, 0, 1_000_000, 0)).toBeCloseTo(0.4, 10);
    expect(costUsd(pricing, "plain", 1_000_000, 0, 0, 1_000_000)).toBeCloseTo(5, 10);
  });

  it("switches to the long-prompt price above the threshold", () => {
    expect(costUsd(pricing, "haiku", 100_000, 0)).toBeCloseTo(0.01, 10);
    expect(costUsd(pricing, "haiku", 200_000, 100_000)).toBeCloseTo(0.1 + 0.25, 10);
  });
});
