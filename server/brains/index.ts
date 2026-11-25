import { config } from "../config";
import { ClaudeBrain } from "./claude";
import { SimulatedBrain } from "./simulated";
import type { Brain } from "./types";

/**
 * The one place that decides which brain drives the agents (BRAIN in .env).
 * `model` is the one picked for this run (CLAUDE_MODEL by default). The
 * simulated brain uses it only to price its token estimates.
 */
export function createBrain(model: string = config.model): Brain {
  if (config.brain === "claude") {
    if (!config.hasApiKey) throw new Error("BRAIN=claude but ANTHROPIC_API_KEY is not set in .env.");
    return new ClaudeBrain(model, config.effort);
  }
  return new SimulatedBrain(model, config.simSpeed);
}
