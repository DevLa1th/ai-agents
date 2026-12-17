import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { BrainKind } from "../shared/types";
import type { ModelPrice } from "./cost";

export { costUsd, type ModelPrice } from "./cost";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Load .env if present (Node 24 built-in). Existing env vars win.
const envFile = path.join(ROOT, ".env");
if (existsSync(envFile)) process.loadEnvFile(envFile);

// Runs, team memory and the workspace live here. AGENTOFFICE_STATE_DIR moves
// them elsewhere (the Claude dry run uses a throwaway folder).
const STATE_DIR = process.env.AGENTOFFICE_STATE_DIR ? path.resolve(process.env.AGENTOFFICE_STATE_DIR) : ROOT;
export const WORKSPACE_DIR = path.join(STATE_DIR, "workspace");
export const DATA_DIR = path.join(STATE_DIR, "data");
export const RUNS_DIR = path.join(DATA_DIR, "runs");
export const MEMORY_FILE = path.join(DATA_DIR, "project-memory.json");
export const SHOTS_DIR = path.join(DATA_DIR, "screenshots");
export const WEB_DIST = path.join(ROOT, "web", "dist");

function num(name: string, fallback: number, min: number, max: number): number {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v >= min && v <= max ? v : fallback;
}

const brainEnv = (process.env.BRAIN ?? "simulated").trim().toLowerCase();
const EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const;
export type Effort = (typeof EFFORTS)[number];
const effortEnv = process.env.CLAUDE_EFFORT?.trim().toLowerCase() || undefined;
if (effortEnv && !(EFFORTS as readonly string[]).includes(effortEnv)) {
  console.warn(`[agentoffice] Ignoring CLAUDE_EFFORT="${effortEnv}": use one of ${EFFORTS.join(", ")}.`);
}

export const config = {
  brain: (brainEnv === "claude" ? "claude" : "simulated") as BrainKind,
  model: (process.env.CLAUDE_MODEL ?? "claude-haiku-5-5").trim(),
  // unset = the model's default effort
  effort: effortEnv && (EFFORTS as readonly string[]).includes(effortEnv) ? (effortEnv as Effort) : undefined,
  hasApiKey: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
  budgetUsd: num("BUDGET_USD", 1, 0.0001, 1000),
  simSpeed: num("SIM_SPEED", 1, 0.1, 20),
  // SERVER_PORT, not PORT: tools that launch dev servers often set PORT for the web UI.
  port: num("SERVER_PORT", 8787, 1, 65535),
  // Only this machine by default. The Docker image sets HOST=0.0.0.0 and Compose
  // publishes the port on 127.0.0.1 only, so it stays local either way.
  host: process.env.HOST?.trim() || "127.0.0.1",
};

/** USD per million tokens, from server/pricing.json (edit that file to update). */
export function loadPricing(): Record<string, ModelPrice> {
  const raw = JSON.parse(readFileSync(path.join(ROOT, "server", "pricing.json"), "utf8"));
  return raw.models;
}
