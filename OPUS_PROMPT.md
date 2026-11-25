# Build "AgentOffice": a visual multi-agent workspace

You are a senior full-stack engineer. Build a complete, working local web app called **AgentOffice** end to end. Do not stop at a plan: write all the code, run it, test it, and fix what breaks. Ask me a question only if you are truly blocked.

## 1. The idea

AgentOffice shows a team of AI agents working together on a software project, visually. Instead of status lights, the user watches a tiny pixel-art office where each agent is a character at a desk. The agents talk to each other in readable conversations, build a real project, and the user acts as the boss who can pause, redirect, approve, or comment at any time.

Agents (each with a name, personality, avatar, color, and role):
- **Design agent:** layouts, UI specs, color palette, copy for screens.
- **Code agent:** writes the actual project files.
- **Security agent:** reviews the code and blocks it until problems are fixed.
- **Docs agent:** writes the README and usage docs from what the others produced.
- A small **Orchestrator** (the project lead, not shown as a desk character, or shown as a manager) that splits the goal into tasks and routes work and messages.

## 2. Required features (all of them)

1. **Visible agent conversations.** Agents message each other (for example, Design: "I need a login screen, 3 fields." Code: "Built it, check the colors."). Show these as speech bubbles above the characters and as a scrollable chat log with sender, recipient, and timestamp. Each message is addressed to a specific agent or to everyone.
2. **Pixel-art office with characters.** A top-down or side-view office rendered on an HTML canvas (or CSS sprites). Each agent has a desk, an avatar, and animated states: idle, thinking, typing/working, talking (bubble), waiting, blocked, done. Agents may walk to another agent's desk to hand over work. Draw the sprites yourself in code (small pixel grids or generated sprite sheets). Do not depend on external image assets.
3. **Live project preview.** A panel next to the office with an iframe showing the project being built, updating as the Code agent writes files, so the user sees the design appear, then get coded, then get fixed. Include a file tree and a viewer for the current file contents.
4. **User as the boss.** Controls: start a run with a goal, pause and resume all or one agent, approve or reject a step at approval gates (design approved, code ready for security, final sign-off), send a comment to one agent or to everyone ("make it darker"), and stop the run. Comments must actually change what happens next.
5. **Shared memory.** A project memory (`project-memory.json`) where agents record decisions: brand colors, tech stack, naming, past mistakes and fixes, and user preferences from comments. Agents read it before each task and write to it after. Show it in a "Team notes" panel, editable by the user.
6. **Cost and time meter.** Per-agent and total: tokens in, tokens out, estimated money, elapsed time. Support a configurable budget cap that automatically pauses the run when reached. Use a pricing table in a config file that is easy to update. In simulated mode, generate plausible fake token counts so the meter is fully demonstrable.

## 3. Key architecture requirement: swappable "brain"

I do **not** have an API key yet. Build the app so it works fully **without** one, then add real Claude later by changing one setting.

- Define a `Brain` interface, for example `think(agent, context) -> AsyncIterable<AgentEvent>`, where events include `message`, `tool_call` (write_file, read_file), `memory_write`, `usage`, `request_approval`, and `done`.
- Implement **`SimulatedBrain`** first: a scripted but convincing multi-step run for the sample project (see section 5), with realistic delays, token counts, one security finding that causes a rejection and a fix loop, and reactions to user comments (for example, a comment containing "darker" changes the palette in the generated project and is recorded in memory).
- Implement **`ClaudeBrain`** as well, using the Anthropic API (the `@anthropic-ai/sdk` package, or the Claude Agent SDK where sensible) with the API key read from `ANTHROPIC_API_KEY` in a `.env` file. Each agent gets its own system prompt (role, personality, rules, tools). Use tool use for write_file, read_file, send_message, read_memory, write_memory, and request_approval. It must be untested-but-complete: clear code, with a README section explaining how to enable it. Choose the model via config, defaulting to a cheaper model for development.
- Switching is a single env/config value (`BRAIN=simulated|claude`). The UI must not know or care which one is active, and should show a small badge saying which mode is on.
- Never hardcode, log, or commit the API key. Add `.env.example` and a `.gitignore` that excludes `.env`.

## 4. Tech stack and structure

- Node.js (v24 is installed) with TypeScript. Frontend: Vite + React + TypeScript. Backend: a small Node server (Express or Fastify) with a WebSocket connection (`ws`) streaming events to the browser. Use a single `npm run dev` that starts both.
- Use a clean monorepo-style layout, for example `/server` (orchestrator, brains, agents, tools, memory, cost), `/web` (UI), `/shared` (event types), `/workspace` (the generated project the agents write into, sandboxed: agents may only read and write inside this folder, with path traversal blocked).
- Every state change is an event on one typed event stream. The UI is a pure function of the event stream, so a run can be **recorded and replayed**. Save each run as a JSON event log and add a basic Replay button (play back at 1x/2x/4x). This is a stretch goal; build it if time allows, but design the architecture to make it easy.
- Keep dependencies minimal. No database; JSON files are fine.

## 5. Sample project for the first demo

Goal the user can type or pick from a template: **"Build a landing page for a coffee shop called Bean There."** The simulated run should produce a real, viewable `index.html`, `styles.css`, and `script.js` in `/workspace`, plus a `README.md`, so the live preview shows an actual page that visibly improves (design draft, then styled code, then security fix such as removing an inline script or adding a safe form handling, then final polish). Include 2 or 3 other templates (a to-do app, a portfolio page) as simple selectable goals; the simulated brain may reuse a generic script with substituted details.

## 6. UI/UX requirements

- Dark, modern, polished layout: office view (largest), chat log, live preview with file tree, team notes (memory), cost meter, and a control bar. Responsive down to a laptop screen.
- A clear status for each agent at all times. Highlight whichever agent is currently speaking.
- Approval gates appear as a clear card with Approve / Reject (with optional reason) and a Comment box.
- Smooth animation, but keep it performant (requestAnimationFrame, no needless re-renders).
- Accessible basics: keyboard-operable controls, sufficient contrast, and a toggle to reduce motion.

## 7. Quality bar and process

1. Start by writing a short plan, then implement in this order: shared types and event stream, server and orchestrator, SimulatedBrain, minimal chat-log UI (prove the agents talk), controls and cost meter, memory, live preview, then the pixel-art office and animation, then ClaudeBrain, then polish.
2. Run the app yourself, open it in a browser, and verify each of the six required features works. Fix bugs before declaring anything done. Report honestly what works, what does not, and what you did not test (the ClaudeBrain cannot be tested without a key, so say so).
3. Handle errors gracefully: failed agent steps, dropped WebSocket (auto-reconnect), a paused run, and budget exceeded.
4. Security basics: sandboxed file access, no secrets in logs or the repo, validate all inbound WebSocket messages.
5. Write a `README.md` covering setup (`npm install`, `npm run dev`), how to use each feature, how to add an API key and switch to `BRAIN=claude`, how to add a new agent, and how to update pricing.
6. Keep the code readable with brief comments only where the logic is not obvious.

## 8. Definition of done

- `npm install && npm run dev` starts the app with no API key and the simulated demo runs end to end, with all six features visibly working.
- Switching to `BRAIN=claude` with a valid key is a one-line change, and the code path is complete and reviewed.
- A final message from you summarizing what was built, how to run it, known limitations, and suggested next steps.
