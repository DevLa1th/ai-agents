import { afterEach, describe, expect, it, vi } from "vitest";

// Settings come from the environment. The server must stay on this machine
// unless HOST is set on purpose (the Docker image sets it).

const saved = { ...process.env };

async function load(env: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  return (await import("../server/config")).config;
}

afterEach(() => {
  process.env = { ...saved };
});

describe("config", () => {
  it("listens on 127.0.0.1 unless HOST is set", async () => {
    expect((await load({ HOST: undefined })).host).toBe("127.0.0.1");
    expect((await load({ HOST: "  " })).host).toBe("127.0.0.1");
    expect((await load({ HOST: " 0.0.0.0 " })).host).toBe("0.0.0.0");
  });

  it("falls back to safe defaults for bad numbers and unknown brains", async () => {
    const c = await load({ SERVER_PORT: "99999", BUDGET_USD: "-1", BRAIN: "gpt" });
    expect(c.port).toBe(8787);
    expect(c.budgetUsd).toBe(1);
    expect(c.brain).toBe("simulated");
  });

  it("reads the brain, port and budget when they are valid", async () => {
    const c = await load({ SERVER_PORT: "9000", BUDGET_USD: "2.5", BRAIN: " Claude " });
    expect(c).toMatchObject({ port: 9000, budgetUsd: 2.5, brain: "claude" });
  });
});
