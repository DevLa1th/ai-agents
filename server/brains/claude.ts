import Anthropic from "@anthropic-ai/sdk";
import { AGENT_IDS, type AgentId, type Recipient } from "../../shared/types";
import type { Effort } from "../config";
import type { MemoryWrite } from "../memory";
import { describeLook, VIEWPORTS, type Device } from "../look";
import { systemPrompt, taskPrompt } from "./prompts";
import type { AgentEvent, Brain, BrainContext, EventOutcome, Task, TaskResult, ThinkGenerator } from "./types";

// Real agents backed by the Claude API. Same Brain interface as the simulated
// one, so the orchestrator and UI don't change. Uses a manual tool-use loop so
// each tool call becomes a visible event (and file writes go through the
// sandbox in the orchestrator).

// A build writes several files one per reply and checks the page, so allow room.
export const MAX_TURNS = 40;
// Room for a large file plus the model's thinking; streamed, so long turns can't time out.
export const MAX_TOKENS = 64000;
// Times a task may recover from a reply that hit MAX_TOKENS before it gives up.
const MAX_CUTOFF_RETRIES = 2;
const RECIPIENTS = [...AGENT_IDS, "all", "user"];

// How hard the model thinks on each task (unless CLAUDE_EFFORT overrides it).
// Making things gets "high"; short chat and bookkeeping get "low".
export const TASK_EFFORT: Record<Task["kind"], Effort> = {
  kickoff: "low",
  triage: "low",
  wrapup: "low",
  comment: "medium",
  followup: "medium",
  survey: "medium",
  design: "high",
  build: "high",
  edit: "high",
  polish: "high",
  fix: "high",
  visual_fix: "high",
  qa_fix: "high",
  revise: "high",
  review: "high",
  visual_review: "high",
  test: "high",
  docs: "high",
};

/** In an edit run Ada reads the boss's code to split the request into changes, so she thinks harder. */
export function taskEffort(ctx: Pick<BrainContext, "task" | "project">): Effort {
  return ctx.project && ctx.task.kind === "kickoff" ? "medium" : TASK_EFFORT[ctx.task.kind];
}
const HEX = { type: "string", pattern: "^#[0-9a-fA-F]{6}$" };

export const TOOLS: Record<string, Anthropic.Tool> = {
  send_message: {
    name: "send_message",
    description: "Say something to a teammate, everyone, or the boss. Shown as a speech bubble and in the team chat.",
    input_schema: {
      type: "object",
      properties: {
        to: { type: "string", enum: RECIPIENTS, description: 'Agent id, "all", or "user" (the boss)' },
        text: { type: "string", description: "One or two short sentences." },
      },
      required: ["to", "text"],
    },
  },
  write_file: {
    name: "write_file",
    description: "Create or overwrite a file in the project workspace. Use relative paths like index.html.",
    input_schema: {
      type: "object",
      properties: { path: { type: "string" }, content: { type: "string" } },
      required: ["path", "content"],
    },
  },
  read_file: {
    name: "read_file",
    description: "Read a file from the project workspace.",
    input_schema: { type: "object", properties: { path: { type: "string" } }, required: ["path"] },
  },
  list_files: {
    name: "list_files",
    description: "List all files in the project workspace.",
    input_schema: { type: "object", properties: {} },
  },
  read_memory: {
    name: "read_memory",
    description: "Read the team's shared memory: brand tokens, stack, decisions, lessons and boss preferences.",
    input_schema: { type: "object", properties: {} },
  },
  write_memory: {
    name: "write_memory",
    description: 'Add a note to shared memory. "stack" takes a comma-separated list; "project" takes the project name.',
    input_schema: {
      type: "object",
      properties: {
        section: { type: "string", enum: ["decisions", "lessons", "preferences", "stack", "project"] },
        text: { type: "string" },
      },
      required: ["section", "text"],
    },
  },
  update_brand: {
    name: "update_brand",
    description: "Update the brand tokens in shared memory. Only include fields you want to change.",
    input_schema: {
      type: "object",
      properties: {
        bg: HEX,
        surface: HEX,
        text: HEX,
        muted: HEX,
        accent: HEX,
        accent2: HEX,
        font: { type: "string", description: "CSS font-family stack (system fonts only)" },
        tone: { type: "string" },
        radius: { type: "number", minimum: 0, maximum: 64 },
        heading_scale: { type: "number", minimum: 0.5, maximum: 3 },
      },
    },
  },
  handoff: {
    name: "handoff",
    description: "Walk over and hand a piece of work to a teammate (shown as an animation).",
    input_schema: {
      type: "object",
      properties: { to: { type: "string", enum: [...AGENT_IDS] }, what: { type: "string" } },
      required: ["to", "what"],
    },
  },
  look_at_page: {
    name: "look_at_page",
    description:
      "Open index.html in a real headless browser and see it: screenshots at desktop (1280x800) and phone (390x844) sizes, screen by screen from the top, plus measured checks (sideways scrolling, WCAG text contrast, text under 12px, script errors, missing files). Scroll-triggered animations have already run.",
    input_schema: {
      type: "object",
      properties: { device: { type: "string", enum: ["both", "desktop", "phone"], description: 'Default "both".' } },
    },
  },
  check_page: {
    name: "check_page",
    description:
      "Load index.html in a real headless browser at desktop (1280px) and phone (390px) widths and report what a browser measured: JavaScript errors, sideways scrolling, low-contrast text, text under 12px, and missing files or images. Text only, no screenshots. Run it after you write or change files, and fix whatever it reports.",
    input_schema: { type: "object", properties: {} },
  },
  request_approval: {
    name: "request_approval",
    description: "Ask the boss to approve your work. Shown as an approval card after you finish the task.",
    input_schema: {
      type: "object",
      properties: { title: { type: "string" }, summary: { type: "string" } },
      required: ["title", "summary"],
    },
  },
  finish_task: {
    name: "finish_task",
    description: "Call exactly once when your task is complete.",
    input_schema: {
      type: "object",
      properties: {
        summary: { type: "string" },
        verdict: { type: "string", enum: ["pass", "fail"], description: "Reviews and tests only." },
        findings: { type: "array", items: { type: "string" }, description: "Reviews and tests only: one entry per problem." },
        route_to: { type: "string", enum: [...AGENT_IDS], description: "Triage only: who should handle the comment." },
        follow_up: {
          type: "object",
          description: "Optional: ask a teammate to do a follow-up change.",
          properties: { agent: { type: "string", enum: [...AGENT_IDS] }, instruction: { type: "string" } },
          required: ["agent", "instruction"],
        },
      },
      required: ["summary"],
    },
  },
};

const COMMON = ["send_message", "read_file", "list_files", "read_memory", "write_memory", "handoff", "finish_task"];
export const AGENT_TOOLS: Record<AgentId, string[]> = {
  lead: COMMON,
  design: [...COMMON, "write_file", "update_brand", "check_page", "request_approval"],
  code: [...COMMON, "write_file", "update_brand", "check_page", "request_approval"],
  security: COMMON,
  visual: [...COMMON, "look_at_page"],
  qa: [...COMMON, "check_page"],
  docs: [...COMMON, "write_file", "request_approval"],
};

type Input = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : undefined);

interface ToolOutput {
  content: string | Array<Anthropic.TextBlockParam | Anthropic.ImageBlockParam>;
  isError?: boolean;
  done?: TaskResult;
}

export class ClaudeBrain implements Brain {
  readonly kind = "claude" as const;
  private client: Anthropic;

  constructor(
    readonly model: string,
    private effort?: Effort,
  ) {
    // Reads ANTHROPIC_API_KEY from the environment. Never log the key.
    this.client = new Anthropic();
  }

  async *think(ctx: BrainContext): ThinkGenerator {
    // Tool inputs (whole files) stream as they're generated. The API doesn't
    // validate streamed inputs, so runTool checks every field itself, and
    // nothing runs if the turn was cut off (see the stop_reason checks below).
    const tools = AGENT_TOOLS[ctx.agent].map((n) => ({ ...TOOLS[n], eager_input_streaming: true }));
    const messages: Anthropic.MessageParam[] = [{ role: "user", content: await taskPrompt(ctx) }];
    const effort = this.effort ?? taskEffort(ctx);
    let result: TaskResult | undefined;
    let nudged = false;
    let cutoffs = 0;

    yield { type: "status", status: "thinking" };
    for (let turn = 0; turn < MAX_TURNS && !result; turn++) {
      let response: Anthropic.Message;
      try {
        response = await this.client.messages
          .stream(
            {
              model: this.model,
              max_tokens: MAX_TOKENS,
              system: systemPrompt(ctx.agent, ctx.project),
              tools,
              messages,
              // Each turn re-sends the same prompt plus a little more: cache it.
              cache_control: { type: "ephemeral" },
              output_config: { effort },
            },
            { signal: ctx.signal },
          )
          .finalMessage();
      } catch (err) {
        throw new Error(describeApiError(err, this.model));
      }

      const u = response.usage;
      const cacheRead = u.cache_read_input_tokens ?? 0;
      const cacheWrite = u.cache_creation_input_tokens ?? 0;
      yield {
        type: "usage",
        inputTokens: u.input_tokens + cacheRead + cacheWrite,
        outputTokens: u.output_tokens,
        cacheReadTokens: cacheRead,
        cacheWriteTokens: cacheWrite,
      };

      if (response.stop_reason === "refusal") throw new Error("The model declined this request.");
      if (response.stop_reason === "max_tokens") {
        // A tool input cut off mid-file may still parse as a valid (truncated)
        // object, so nothing in this reply runs. The reply is dropped rather than
        // kept, so the history stays exactly as the model saw it, and the agent
        // is asked to try again in smaller pieces.
        if (++cutoffs > MAX_CUTOFF_RETRIES) throw new Error("Replies kept getting cut off (max_tokens) even in smaller pieces.");
        yield { type: "status", status: "working", detail: "reply was too long, retrying in smaller pieces" };
        messages.push({
          role: "user",
          content: `Your last reply was cut off because it was too long, so none of it was applied (no files were written). Try again with less in one reply: write one file per reply, and if a single file is very large, split it into several smaller files (for example script.js plus cart.js, each linked from index.html).`,
        });
        turn--;
        continue;
      }

      messages.push({ role: "assistant", content: response.content });
      const thoughts = response.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text.trim()).filter(Boolean);
      if (thoughts.length) yield { type: "status", status: "working", detail: thoughts.join(" ").slice(0, 80) };

      const toolUses = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
      if (toolUses.length === 0) {
        if (nudged) {
          result = { summary: thoughts.join(" ").slice(0, 300) || "Done" };
          break;
        }
        nudged = true;
        messages.push({ role: "user", content: "If your task is complete, call finish_task. Otherwise continue using the tools." });
        continue;
      }

      // All results go back in a single user message.
      const results: Array<Anthropic.ToolResultBlockParam | Anthropic.TextBlockParam> = [];
      for (const tu of toolUses) {
        const out: ToolOutput = yield* this.runTool(ctx, tu.name, (tu.input ?? {}) as Input);
        results.push({ type: "tool_result", tool_use_id: tu.id, content: out.content, ...(out.isError ? { is_error: true } : {}) });
        if (out.done) result = out.done;
      }
      const left = MAX_TURNS - turn - 1;
      if (!result && left === 4) results.push({ type: "text", text: `You have ${left} replies left for this task. Finish the most important remaining work, then call finish_task.` });
      messages.push({ role: "user", content: results });
    }
    // Running out of turns means the work is probably half done: say so instead
    // of letting the next agent pick up an unfinished site.
    if (!result) throw new Error(`Ran out of turns (${MAX_TURNS}) before finishing the task.`);
    return result;
  }

  private async *runTool(ctx: BrainContext, name: string, input: Input): AsyncGenerator<AgentEvent, ToolOutput, EventOutcome | undefined> {
    const bad = (msg: string): ToolOutput => ({ content: msg, isError: true });
    switch (name) {
      case "send_message": {
        const to = str(input.to);
        const text = str(input.text);
        if (!to || !RECIPIENTS.includes(to) || !text) return bad("send_message needs a valid 'to' and 'text'.");
        yield { type: "message", to: to as Recipient, text };
        return { content: "Delivered." };
      }
      case "write_file": {
        const path = str(input.path);
        const content = str(input.content);
        if (!path || content === undefined) return bad("write_file needs 'path' and 'content' strings.");
        const outcome = yield { type: "write_file", path, content };
        return outcome?.ok === false ? bad(`Write refused: ${outcome.error}`) : { content: `Wrote ${path} (${content.length} chars).` };
      }
      case "read_file": {
        const path = str(input.path);
        if (!path) return bad("read_file needs 'path'.");
        const text = await ctx.readFile(path);
        return text === null ? bad(`File not found: ${path}`) : { content: text };
      }
      case "list_files":
        return { content: (await ctx.listFiles()).join("\n") || "(empty)" };
      case "read_memory":
        return { content: JSON.stringify(ctx.getMemory(), null, 2) };
      case "write_memory": {
        const section = str(input.section);
        const text = str(input.text);
        if (!section || !text) return bad("write_memory needs 'section' and 'text'.");
        let write: MemoryWrite;
        if (section === "stack") write = { section, items: text.split(",").map((s) => s.trim()) };
        else if (section === "project") {
          // Only the name: the goal stays in the boss's own words (set by the orchestrator).
          write = { section, name: text.split(":")[0].trim() };
        } else if (section === "decisions" || section === "lessons" || section === "preferences") write = { section, text };
        else return bad("Unknown memory section.");
        const outcome = yield { type: "memory_write", write };
        return outcome?.ok === false ? bad(outcome.error ?? "Rejected") : { content: "Saved to team memory." };
      }
      case "update_brand": {
        const palette: Record<string, string> = {};
        for (const k of ["bg", "surface", "text", "muted", "accent", "accent2"]) {
          const v = str(input[k]);
          if (v) palette[k] = v;
        }
        const write: MemoryWrite = {
          section: "brand",
          ...(Object.keys(palette).length ? { palette } : {}),
          ...(str(input.font) ? { font: str(input.font) } : {}),
          ...(str(input.tone) ? { tone: str(input.tone) } : {}),
          ...(typeof input.radius === "number" ? { radius: input.radius } : {}),
          ...(typeof input.heading_scale === "number" ? { headingScale: input.heading_scale } : {}),
        };
        const outcome = yield { type: "memory_write", write };
        return outcome?.ok === false ? bad(outcome.error ?? "Rejected") : { content: "Brand updated." };
      }
      case "handoff": {
        const to = str(input.to);
        if (!to || !(AGENT_IDS as readonly string[]).includes(to)) return bad("handoff needs a valid 'to'.");
        yield { type: "handoff", to: to as AgentId, what: str(input.what) ?? "work" };
        return { content: "Handed off." };
      }
      case "look_at_page": {
        const d = str(input.device);
        const devices: Device[] = d === "desktop" || d === "phone" ? [d] : ["desktop", "phone"];
        let look;
        try {
          look = await ctx.lookAtPage(devices);
        } catch (err) {
          return bad(`Couldn't open the page: ${err instanceof Error ? err.message : String(err)}. Review the files with read_file instead.`);
        }
        const content: ToolOutput["content"] = [{ type: "text", text: describeLook(look) }];
        for (const s of look.shots) {
          content.push({ type: "text", text: `${VIEWPORTS[s.device].label}, screen ${s.index} of ${s.total}:` });
          content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: s.jpeg.toString("base64") } });
        }
        return { content };
      }
      case "check_page": {
        let look;
        try {
          look = await ctx.lookAtPage(["desktop", "phone"]);
        } catch (err) {
          return bad(`Couldn't open the page: ${err instanceof Error ? err.message : String(err)}. Check the files with read_file instead.`);
        }
        return { content: describeLook(look, false) };
      }
      case "request_approval": {
        const title = str(input.title);
        const summary = str(input.summary);
        if (!title || !summary) return bad("request_approval needs 'title' and 'summary'.");
        yield { type: "request_approval", title, summary };
        return { content: "Approval card queued. It is shown to the boss when you finish the task." };
      }
      case "finish_task": {
        const verdict = input.verdict === "pass" || input.verdict === "fail" ? input.verdict : undefined;
        const findings = Array.isArray(input.findings) ? input.findings.filter((f): f is string => typeof f === "string") : undefined;
        const routeTo = str(input.route_to) as AgentId | undefined;
        const fu = input.follow_up as Input | undefined;
        const followUp =
          fu && str(fu.agent) && (AGENT_IDS as readonly string[]).includes(str(fu.agent)!) && str(fu.instruction)
            ? { agent: str(fu.agent) as AgentId, instruction: str(fu.instruction)! }
            : undefined;
        return {
          content: "Task complete.",
          done: { summary: str(input.summary) ?? "Done", verdict, findings, routeTo: routeTo && (AGENT_IDS as readonly string[]).includes(routeTo) ? routeTo : undefined, followUp },
        };
      }
      default:
        return bad(`Unknown tool: ${name}`);
    }
  }
}

function describeApiError(err: unknown, model: string): string {
  if (err instanceof Anthropic.APIUserAbortError) return "Request cancelled";
  if (err instanceof Anthropic.AuthenticationError) return "The API key was rejected. Check ANTHROPIC_API_KEY in .env.";
  if (err instanceof Anthropic.PermissionDeniedError) return "This API key doesn't have access to that model or feature.";
  if (err instanceof Anthropic.NotFoundError) return `Model "${model}" isn't available to this API key. Pick another model.`;
  if (err instanceof Anthropic.RateLimitError) return "Rate limited by the API. Wait a moment, then resume.";
  if (err instanceof Anthropic.BadRequestError) return `The API rejected the request: ${err.message}`;
  if (err instanceof Anthropic.APIConnectionError) return "Couldn't reach the Anthropic API. Check your internet connection.";
  if (err instanceof Anthropic.APIError) return `API error (${err.status ?? "?"}): ${err.message}`;
  return err instanceof Error ? err.message : String(err);
}
