# How the AgentOffice agents work

This is the map of the agent system: the parts, the workflow, what each agent takes in and gives back, and which APIs it all runs on. The exact prompts are in [agent-prompts.md](agent-prompts.md) (generated from the code with `npm run prompts`).

## In one paragraph

AgentOffice is a Node.js server written in TypeScript. It runs a fixed **pipeline** of tasks. Each task goes to one of seven **agents**. An agent is not a separate program: it is the Claude model called with that agent's **system prompt** (who it is), a **task prompt** (what to do now, plus the project's current state) and a set of **tools** (write a file, message a teammate, check the page in a browser, and so on). The model works in a loop of calling tools and reading the results until it calls `finish_task`. Everything that happens is streamed to the browser as events, so you watch it live in the office.

---

## 1. The parts

```mermaid
flowchart LR
  subgraph Browser["Your browser (React + three.js)"]
    UI["Office, team chat, live preview,<br/>approval cards, cost meter"]
  end

  subgraph Server["Node.js server (TypeScript), 127.0.0.1:8787"]
    Hub["Hub<br/>validates commands"]
    Orch["Orchestrator<br/>pipeline, gates, fix loops,<br/>pause, budget"]
    Brain["Brain<br/>ClaudeBrain or SimulatedBrain"]
    WS[("workspace/<br/>the site being built")]
    Mem[("data/project-memory.json<br/>team notes")]
    Runs[("data/runs/*.json<br/>saved runs")]
    Cam["Camera (Playwright)<br/>headless Chrome or Edge"]
  end

  API["Claude Messages API<br/>api.anthropic.com/v1/messages"]

  UI <-->|"WebSocket /ws<br/>commands and events"| Hub
  Hub --> Orch
  Orch -->|"one task at a time"| Brain
  Brain <-->|"HTTPS, streamed<br/>@anthropic-ai/sdk"| API
  Orch --> WS
  Orch --> Mem
  Orch --> Runs
  Orch --> Cam
  Cam -->|"loads"| WS
```

| Part | File | Job |
|---|---|---|
| Hub | `server/hub.ts` | Receives your commands (start, approve, comment, pause...), starts a run, sends events to every open tab. |
| Orchestrator | `server/orchestrator.ts` | Runs the pipeline in order, waits at approval gates, loops reviews and fixes, enforces pause and budget, and applies everything an agent does (writes files, saves memory). |
| ClaudeBrain | `server/brains/claude.ts` | The real agents: calls the Claude API, runs the tool loop, validates every tool call. |
| SimulatedBrain | `server/brains/simulated.ts` | Free scripted agents for demos. Fills templates; it does not really design or code. |
| Prompts | `server/brains/prompts.ts`, `shared/agents.ts` | The system prompt, the task prompts, and each agent's name, role and personality. |
| Workspace | `server/sandbox.ts` | The only folder agents can touch. Checks every path (no `..`, no hidden files, only .html .css .js .md .json .txt .svg, 256 KB per file). |
| Team memory | `server/memory.ts` | Shared notes: brand tokens, stack, decisions, lessons, your preferences. |
| Camera | `server/screenshot.ts`, `server/look.ts` | Opens the site in a headless browser, takes screenshots and measures it (script errors, contrast, overflow, missing files). |

`BRAIN=claude` in `.env` picks the real agents; `BRAIN=simulated` (the default without a key) picks the scripted ones.

---

## 2. The workflow

```mermaid
flowchart TD
  start([You press Start]) --> K["Ada: kickoff"]
  K --> D["Mira: design<br/>brand, spec, page map, styled mockup"]
  D --> G1{"Gate 1:<br/>approve design?"}
  G1 -- reject + reason --> D
  G1 -- approve --> B["Kai: build<br/>the working site"]
  B --> G2{"Gate 2:<br/>send to security?"}
  G2 -- reject + reason --> RV["Kai: revise"] --> G2
  G2 -- approve --> S["Rex: security review"]
  S -- fail + findings --> SF["Kai: fix"] --> S
  S -- pass --> P["Kai: polish"]
  P --> V["Iris: visual review<br/>(screenshots)"]
  V -- fail + findings --> VF["Kai: visual fix"] --> V
  V -- pass --> Q["Quinn: QA test"]
  Q -- fail + findings --> QF["Kai: QA fix"] --> Q
  Q -- pass --> O["Ollie: docs"]
  O --> G3{"Gate 3:<br/>final sign-off?"}
  G3 -- reject + reason --> R2["Kai: revise, Ollie: docs"] --> G3
  G3 -- approve --> W["Ada: wrap-up"] --> done([Shipped])
```

- **Gates** wait for you. With **Auto-approve** ticked in the top bar, every gate is approved automatically and the team works start to finish.
- **Loops** are capped: security 3 rounds, visual 2, QA 3, each gate 3.
- **Your comments** are handled between steps and while a gate is waiting: a comment to everyone goes to Ada, who routes it; a comment to one agent goes straight to them.
- **Errors**: a task that fails is retried once, then the run pauses so you can resume (which retries again).
- **Budget**: when spending reaches the budget, the run pauses. Raise it to continue.
- **Start of every run**: the workspace is emptied. If the goal is different from the last run's, the old project's notes (name, brand, stack, decisions) are cleared too; lessons and your preferences carry over.

### Editing an existing project

When you open a folder with **Open project** and press **Start edits**, the run changes that site instead of building a new one:

```mermaid
flowchart TD
  open([You open a folder]) --> C["Copy the files into the workspace<br/>(written as yours, not by an agent)"]
  C --> K["Ada: kickoff<br/>reads the site, plans the change"]
  K --> SV["Mira: design survey<br/>records the real colors and fonts"]
  SV --> E["Kai: edit<br/>changes only what was asked"]
  E --> G2{"Gate:<br/>send to security?"}
  G2 -- reject + reason --> RV["Kai: revise"] --> G2
  G2 -- approve --> S["Rex: security review"]
  S -- fail --> SF["Kai: fix"] --> S
  S -- pass --> V["Iris: visual review"]
  V -- fail --> VF["Kai: visual fix"] --> V
  V -- pass --> Q["Quinn: QA test"]
  Q -- fail --> QF["Kai: QA fix"] --> Q
  Q -- pass --> O["Ollie: docs<br/>README 'Changes' section"]
  O --> G3{"Gate:<br/>final sign-off?"}
  G3 -- approve --> W["Ada: wrap-up"] --> done([Changes shipped])
```

- No design mockup, design gate or polish step, so you approve twice instead of three times.
- Every task prompt carries the boss's request in `<boss_request>` and an `<existing_project>` block listing the files that weren't copied (images, fonts, oversized files). The system prompt switches to edit rules: change only what was asked, the site's own CSS is the source of truth, keep links to files you can't see, and a missing CSP is not a blocker.
- Iris's browser serves a grey placeholder for left-out images (and an empty reply for other left-out files), so they are never reported as missing.
- The project's notes are reset for the opened project (lessons and preferences carry over, as with a new goal).
- The simulated brain never writes over your files in an edit run: it runs the real checks and records what it found in `CHANGES.md`.

---

## 3. One agent at work (inside a task)

Each task is a fresh conversation with the model. This is the loop in `ClaudeBrain.think()`:

```mermaid
sequenceDiagram
  participant O as Orchestrator
  participant A as ClaudeBrain (the agent)
  participant C as Claude Messages API
  O->>A: task + context (goal, memory, files, chat)
  loop until finish_task (max 40 replies)
    A->>C: system prompt + task prompt + history + tools (streamed)
    C-->>A: reply: thinking, text, tool_use blocks
    A->>O: each tool call as an event (write_file, message, ...)
    O-->>A: result (ok, or why it was refused)
    A->>A: add the tool results to the history
  end
  A-->>O: TaskResult (summary, verdict, findings, routing)
```

Safety nets in the loop:
- **Reply too long** (`stop_reason: max_tokens`): nothing from that reply runs (a cut-off file could look valid). The agent is told to retry with one file per reply, or to split big files. It can recover twice; a third cut-off fails the task.
- **Running out of turns**: with 4 replies left the agent is told to wrap up. If it still doesn't finish, the task fails visibly instead of passing on a half-built site.
- **No tool call**: the agent is nudged once to continue or call `finish_task`.
- **Refusal** (`stop_reason: refusal`): the task fails with a clear message.
- **Every tool input is checked** before it runs (types, allowed values, file paths), because streamed tool inputs are not validated by the API.

---

## 4. The agents: inputs and outputs

### What every agent receives (input)

1. **System prompt** (`systemPrompt(agent)`): name, role, personality, the team list, how to work (tools only, sandbox rules, one file per reply, security rules) and the quality bar (every feature must work, no placeholders, real copy, responsive, accessible). Cached between turns.
2. **Task prompt** (`taskPrompt(ctx)`), sent as the first message:

   ```xml
   <project_goal>your goal, word for word</project_goal>
   <team_memory>brand tokens, stack, decisions, lessons, preferences (JSON)</team_memory>
   <workspace_files>the file list</workspace_files>
   <recent_team_chat>the last 15 messages</recent_team_chat>
   <your_task>what to do now (see agent-prompts.md)</your_task>
   ```
3. **Tool results** during the task: file contents, memory, browser measurements, screenshots.

### What an agent gives back (output)

| Output | How | Where it ends up |
|---|---|---|
| Files | `write_file` | `workspace/` (and the live preview) |
| Messages | `send_message` | Speech bubbles and the team chat |
| Notes | `write_memory`, `update_brand` | `data/project-memory.json` (Team notes) |
| Handoffs | `handoff` | The walk-over animation |
| Approval card text | `request_approval` | The gate card you approve or reject |
| Task result | `finish_task` | Back to the orchestrator: `summary`, and for reviewers `verdict` (pass/fail) and `findings` (one per problem), for Ada's triage `route_to`, and optionally `follow_up` for a teammate |

### Per agent

| Agent | Tasks | Main inputs it reads | Main outputs | Extra tools | Effort |
|---|---|---|---|---|---|
| **Ada** (lead) | kickoff, triage, wrap-up | your goal, your comments | plan message, project name and stack in memory, routing decision | none | low |
| **Mira** (design) | design | goal, memory | brand tokens, `design-spec.md`, `page-map.svg`, a styled `index.html` + `styles.css` mockup, approval card | write_file, update_brand, check_page | high |
| **Kai** (code) | build, fix, polish, visual fix, QA fix, revise | spec, mockup, memory lessons, findings | the working site: `index.html`, `styles.css`, `script.js` (and more scripts if needed) | write_file, update_brand, check_page | high |
| **Rex** (security) | security review | the HTML and scripts | pass/fail + findings, lessons | none | high |
| **Iris** (visual) | visual review | screenshots at 1280px and 390px, measurements, spec | pass/fail + findings with CSS/HTML fixes, lessons | look_at_page | high |
| **Quinn** (QA) | QA test | browser measurements, all files, the goal's feature list | pass/fail + bug reports with steps to reproduce, lessons | check_page | high |
| **Ollie** (docs) | docs | every file | `README.md`, `how-it-works.svg`, approval card | write_file | high |

Everyone also has `send_message`, `read_file`, `list_files`, `read_memory`, `write_memory`, `handoff` and `finish_task`. Any agent can get a direct comment from you (effort medium).

**What they build:** a plain HTML, CSS and JavaScript site with no build step and nothing loaded from the internet, so it runs in the sandboxed preview and opens from a double-click. Frameworks like React, Tailwind or a Node backend are outside what these agents can produce today.

---

## 5. The APIs

### Claude Messages API (the agents' brains)

| | |
|---|---|
| API | Anthropic **Messages API**, `POST https://api.anthropic.com/v1/messages` |
| Client | Official TypeScript SDK `@anthropic-ai/sdk` (`client.messages.stream(...).finalMessage()`) |
| Style | **Tool use with a manual loop**: the app defines the tools (JSON Schema), the model asks to call them, the app runs them and returns `tool_result` blocks |
| Streaming | Every request is streamed, and tool inputs stream as they're written (`eager_input_streaming`), so long files can't time out |
| Output room | `max_tokens` 64,000 per reply |
| Thinking | Each model's default (adaptive thinking on current models); how hard it thinks is set per task with `output_config.effort` (high for making and reviewing, low for chat). `CLAUDE_EFFORT` in `.env` overrides it for every task |
| Prompt caching | `cache_control: {type: "ephemeral"}` on every request, so each repeat turn reads the system prompt, tools and history from cache at about a tenth of the price |
| Images | Iris's screenshots go in as base64 JPEG image blocks inside the tool result |
| Models | Picked per run in the top bar: Haiku 5.5, Sonnet 5.5, Opus 5.5, Fable 5.2 (prices in `server/pricing.json`) |
| Login | `ANTHROPIC_API_KEY` in `.env`, read by the server only; never logged or sent to the browser. Billing is per token to your Anthropic Console account (not your claude.ai plan) |

### The app's own API (browser to server)

| Endpoint | Type | What |
|---|---|---|
| `ws://localhost:8787/ws` | WebSocket | Commands from the browser: `start` (goal, model, budget, autoApprove, edit), `import_project` (an opened folder's files, at most 2 MB), `clear_import`, `approve`, `reject`, `comment`, `pause`, `resume`, `pause_agent`, `resume_agent`, `stop`, `set_budget`, `update_memory`, `reset_memory`. Messages from the server: `hello` (settings + current run + opened project), `event` (one `RunEvent`), `staged` (the opened project changed), `memory`, `notice`. Only accepts pages from localhost; every command is validated (`shared/validate.ts`); messages are capped at 8 MB. |
| `GET /api/runs`, `GET /api/runs/:id` | HTTP JSON | Saved runs, for Replay |
| `GET /api/shots/:run/:file` | HTTP | Saved screenshots |
| `GET /api/health` | HTTP JSON | Is the server up, which brain |

In development the Vite server on port 5173 forwards `/ws` and `/api` to port 8787.

### The browser camera

Not an outside API: [Playwright](https://playwright.dev) drives the Chrome or Edge already on your computer, headless. The page is served from a made-up address and every outside request is blocked. Used by `look_at_page` (Iris: screenshots + measurements) and `check_page` (Mira, Kai, Quinn: measurements only).

---

## 6. Choosing a model and a budget

| Model | Price per million tokens (input / output) | Quality of what they build |
|---|---|---|
| Haiku 5.5 | $0.10 / $0.50 | Cheapest; fine for trying the app, weakest designs and code |
| Sonnet 5.5 | $2 / $10 | Good real sites; the best value for real work |
| Opus 5.5 | $4 / $20 | Stronger design and code |
| Fable 5.2 | $8 / $40 | Anthropic's most capable; slowest and most expensive |

The run pauses when it reaches the budget, so size the budget to the model. One measured point, from before the current prompts and at the model's default effort: on Sonnet 5.5, kickoff plus design for a 7-feature store cost $0.17. Building, reviewing and fixing cost more than designing, and a task that fails is retried once from the start, so leave headroom. Start with a few dollars of budget for Sonnet and watch the cost meter; the cost of each agent is shown in the Cost & time tab. (Haiku 5.5 costs 5x more on any single request longer than 100K tokens; the meter accounts for that.)

---

## 7. Where to change things

| To change | Edit |
|---|---|
| What an agent is told | `server/brains/prompts.ts`, then `npm run prompts` |
| An agent's name, role, personality | `shared/agents.ts` |
| Which tools an agent has, effort per task, limits | `server/brains/claude.ts` (`AGENT_TOOLS`, `TASK_EFFORT`, `MAX_TURNS`, `MAX_TOKENS`) |
| The order of steps, gates, loop limits | `server/orchestrator.ts` |
| Model prices | `server/pricing.json` |
| Default model, budget, brain | `.env` (`CLAUDE_MODEL`, `BUDGET_USD`, `BRAIN`) |

To check the wiring after a change, for free: `npm run dry-run:claude` (a fake Claude API on your machine that enforces the real API's rules, including a reply cut off at `max_tokens`).
