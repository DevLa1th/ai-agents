# Agent Office

Watch a team of AI agents build a software project together, live, on the 42nd floor of a glass tower at night (or in a tiny pixel-art office).

The app itself is laid out like an architect's drawing set: warm paper, ink and hairline rules, a title block across the top, and numbered sheets (A1 the office, A2 the team chat, A3 the live site, A4 notes and costs). The only colour comes from the team. Labels use a DIN-style signage face (Bahnschrift, which ships with Windows; other systems fall back to DIN Alternate or their system font) and the conversation is set in a book serif.

- **Ada** (Project Lead) breaks the goal into tasks and routes your feedback.
- **Mira** (Designer) picks the palette, type and layout, and drafts a wireframe.
- **Kai** (Engineer) writes the real HTML, CSS and JavaScript.
- **Rex** (Security) reviews the code and blocks it until problems are fixed.
- **Iris** (Art Director) opens the finished page in a real browser, takes screenshots at desktop and phone sizes, measures contrast and layout, and sends Kai concrete fixes.
- **Quinn** (QA Tester) checks every link, form label, empty input and the phone layout, and sends bugs back to Kai.
- **Ollie** (Docs) writes the README.

You are the boss. You approve or reject each step, pause anyone, and send comments like "make it darker" that change what the team does next.

It works **without an API key** (a scripted "simulated brain"), and switches to real Claude agents by changing one line.

---

## Setup

You need [Node.js](https://nodejs.org) 20 or newer (built and tested on Node 24).

```bash
npm install
npm run dev
```

Open **http://localhost:5173**. That's it. No key or account is needed for the simulated mode.

Iris takes screenshots with Google Chrome or Microsoft Edge, whichever is installed (through [Playwright](https://playwright.dev)). With neither, run `npx playwright install chromium` once. Without any browser, Iris falls back to checking the text colors in `styles.css`.

`npm run dev` starts two things: the backend (port 8787) and, once the backend is answering, the web UI (port 5173), which proxies to the backend. Routine disconnects (a tab reloading, or the backend restarting after you edit its code) are not logged as errors; open tabs reconnect on their own.

For a production-style build: `npm run build`, then `npm start`, then open http://localhost:8787.

---

## Using it

### Start a run
Pick a template in the top bar (coffee shop landing page, to-do app, portfolio page) or type your own goal, set a budget, and press **Start**.

### 1. Team conversations
Agents talk to each other in speech bubbles above their heads and in the **Team chat** panel (sender, recipient and time on every message). Toggle **Show events** to hide or show system lines like phase changes and handoffs.

### 2. The office (3D)
The office is the top floor (floor 42) of a glass skyscraper at night, built with [three.js](https://threejs.org). It's shown like an architect's cut-away model: the glass along the back runs floor to ceiling, and the other three sides are cut at window-sill height so you can see in. The tower carries on below, with lit offices on every floor, down to the streets and traffic.

**The floor**
- **Reception:** two lifts showing floor 42, a backlit "AGENT OFFICE" logo on a dark stone wall, a walnut and marble reception desk, and leather waiting chairs.
- **Workspace:** the team's oak desks on carpet tiles, each with a transparent display on an aluminium stand, a keyboard, a desk lamp and a felt panel in the agent's colour.
- **Big screen:** a video wall on walnut slats, showing the live website and the pipeline.
- **Server room** behind glass, with racks that blink faster when the team is busy.
- **Meeting room** with glass walls, a long table, a presentation screen and a pendant light.
- **Reading nook** with a bookshelf, armchairs and a tripod lamp.
- **Coffee bar** with an espresso machine, a lit drinks fridge, and a window bar with stools under globe lights.
- **Lounge** with a sofa, an arc lamp, armchairs and the memory core.
- A ping-pong table, plants, an indoor tree and planters along the glass.
- Polished concrete floors that softly reflect the lamps, the ceiling lights and the city. The company sign sits on the roof, lit towers rise behind the glass, and dust drifts in the lamplight.

**The team are robots.** Each one has a glossy pearl shell, a glass visor with an animated LED face, floating hands, stubby legs with glowing knees and soles, and gear that shows their role. They walk around the office with a proper stride (arms swinging opposite their legs), sit on chairs at their desks, and hop with joy when the project ships:

| Agent | Look |
|---|---|
| Ada (Lead) | Gold shell, star emblem, holographic tablet. Stands by the big screen |
| Mira (Design) | Lilac shell and a beret, with a glowing stylus |
| Kai (Code) | Blue shell and big headphones |
| Rex (Security) | Red shell, guard cap with a gold badge, shield emblem |
| Iris (Art Director) | Pink shell, a gold monocle, an eye emblem and a little camera. Sits nearest the big screen |
| Quinn (QA) | Orange shell and a magnifying glass |
| Ollie (Docs) | Green shell, round glasses and a little book |

Their faces show what they're doing:

| Face | Meaning |
|---|---|
| Blinking, glancing around | Idle |
| Focused eyes, progress bar, typing on a hologram keyboard | Working |
| One eye is a loading spinner, hand on chin | Thinking |
| Equalizer mouth, gesturing | Talking |
| Big round eyes, amber spotlight beam overhead | Waiting for you |
| Red angry eyes, hands on head, red beam | Blocked |
| Heart eyes, arms up | Done (shipped) |
| Closed eyes and "zzz" | Paused |

The antenna light changes color with their status, and the same robot faces appear in the agent cards and the chat.

Prefer the earlier human characters? Switch **Robots / People** in the office toolbar.

**You can watch the work happen**
- **Messages** fly between robots as glowing comets. A message to everyone sends a ripple across the floor. Messages to you fly toward the camera, and yours fly in to the agent you picked.
- **The website they're building** appears live on the giant hologram screen, and updates as they write code. Every file write flies to it as a data packet.
- **The pipeline** (Kickoff, Design, Build, Security, Polish, Visual, QA, Docs, Shipped) runs across the top of that screen.
- **Memory:** every note saved to Team notes flies into the **memory core**, the crystal in the lounge, which pulses. One mote orbits it for every note.
- **Wins:** when security, the visual review or QA passes, there's a burst of green sparks.
- **Shipping** sets off confetti cannons and fireworks over the roof and the city.

**Camera**
- **Director** (on by default) drifts toward whoever is working, like a live broadcast, and pulls back for the finale. Dragging the view turns it off; press **Director** to turn it back on.
- **Drag** to rotate. **Click into the scene, then scroll** to zoom (the page scrolls normally until you click in). On phones, swipe sideways to rotate.
- **Click a robot** to message them. **Reset view** reframes the whole floor (on phones it frames the team's area; zoom out to see the rest), **Full screen** fills your screen (a banner tells you if someone is waiting for your approval).
- **3D / 2D** switches to the original pixel-art office. If your computer can't do WebGL, the app falls back to 2D automatically.

**Reduce motion** freezes the animation and effects, turns off the director, and redraws only a couple of times a second.

**Performance.** The office stops drawing while it's scrolled out of view or the tab is hidden, and runs at up to about 60 to 90 frames a second on fast screens, leaving the processor free for the rest of the page. Static scenery and each character's parts are merged into a few meshes (about 400 draw calls a frame). If frames stay slow for a couple of seconds, the scene works out what's slow and gives up the cheapest thing that fixes it: lower resolution if the graphics card is the bottleneck, or the floor reflections if the processor is, then the glow.

### 3. Live preview
The **Live preview** tab shows the project as it's being built: first the design draft, then the real page, then the security fixes, then the polish pass. The **Files** tab lists every file with its version number and who last wrote it; click one to read it, or keep **Follow latest** on. Diagrams (`.svg` files) are shown as pictures, with a **Code** switch to see their source. The download icon next to a file saves just that file.

### Documents and diagrams
Besides the site itself, the team writes:

| File | By | What it is |
|---|---|---|
| `design-spec.md` | Mira | Palette, type, layout and key copy |
| `page-map.svg` | Mira | A diagram of the page from top to bottom, drawn in the palette, with a note on each section and the colors and font beside it |
| `how-it-works.svg` | Ollie | A diagram of how the files fit together, what happens step by step when someone uses the page, and who checked it |
| `README.md` | Ollie | How to run it, the files, the diagrams, design and security decisions, and your preferences |

### Getting the files out
Press **Download** at the top of the Live preview panel. You get one `.zip` named after the project, with:

- every file the team wrote (the site, the spec, the diagrams and the README),
- `screenshots/`: everything Iris looked at, one folder per review,
- `team-notes.md`: the brand, decisions, lessons and your preferences,
- `run-report.md`: the timeline, each agent's time, tokens and cost, the file list, and the full chat transcript.

It works for old runs too: open **Replay**, pick a run, and press **Download**. The zip is built from the recorded run, so it doesn't matter that the `workspace/` folder only keeps the latest run (it's cleared when a new run starts).

### Iris's screenshots
After the polish pass, Iris opens the page in a real headless browser and looks at it screen by screen, at desktop (1280px) and phone (390px) widths. The screenshots appear in **Team chat** (click one to see it full size), followed by what Iris found. Alongside the screenshots, the browser measures what's easy to miss by eye: text below WCAG AA contrast (4.5:1, or 3:1 for large text), anything wider than the phone screen, text under 12px, script errors, broken images and missing files. If something's wrong, Iris sends Kai a numbered list with the fix, Kai fixes it, and Iris looks again.

The page is served to the browser straight from the workspace, and every outside request is blocked, so the site can't reach the internet. Screenshots are kept in `data/screenshots/` so replays can show them.

### 4. You're the boss
- **Approval gates** appear as a card in the chat: design direction, "send to security review?", and final sign-off. **Approve**, or **Reject** with a reason (for example "make it darker" or "use green"). The agent reworks it and asks again.
- **Comments**: use the box at the bottom of the chat. Send to everyone (Ada routes it to the right person) or to one agent. Visual feedback like *darker, lighter, blue, green, bigger headings, rounder, serif, playful* changes the real files.
- **Pause / Resume** the whole run in the top bar, or one agent with the pause button on their card.
- **Stop** ends the run.

### 5. Shared memory (Team notes)
Agents record brand colors, the tech stack, decisions, **lessons** (mistakes Rex caught) and **boss preferences** in `data/project-memory.json`. They read it before every task.

Memory carries across runs. Try it: run the coffee shop once (Rex will catch an XSS bug, Iris will catch secondary text faded until it's unreadable, and Quinn will catch a phone-layout bug), then run it again. Kai reads the lessons and gets it right from the start, and Rex, Iris and Quinn notice. Your preferences ("make it darker") are applied automatically to the next project too.

Click **Edit** in Team notes to change memory by hand (it's validated before saving), or **Reset** to wipe it.

### 6. Cost and time
The **Cost & time** tab shows tokens in and out, money, and active time per agent, plus totals and elapsed time. Set a **budget**: when spending reaches it, the run pauses automatically. Raise the budget to continue.

In simulated mode the token counts are realistic estimates, priced as your configured `CLAUDE_MODEL`, so the meter shows roughly what a real run would cost.

### Replay
Every run is saved to `data/runs/`. Press **Replay** (when no run is active), pick a run and a speed (1x, 2x, 4x), and watch it again exactly as it happened. Long waits (like you thinking at an approval gate) are shortened.

---

## The online version (to share a link)

`npm run build:online` builds a copy of the app that needs no server: the same orchestrator and simulated team run inside the web page. The result in `web/dist-online/` is a plain static website, so any free static host can serve it (it is published as a claude.ai artifact). To try it on your machine: `npm run build:online`, then `npm run preview:online` and open http://localhost:4173.

What's different online:

| | Your machine (`npm run dev`) | Online |
|---|---|---|
| Agents | Simulated or real Claude | Simulated only (no API key, nothing to pay) |
| Iris's review | Real browser screenshots and measurements | Checks the text colors in `styles.css` (a web page can't start a browser) |
| Files | `workspace/` | Kept in the page while it's open |
| Team notes | `data/project-memory.json` | Saved in each visitor's browser |
| Replay | Every saved run | Runs from this visit, plus a bundled example run with Iris's real screenshots |
| Download | Saves straight away | The host asks the visitor to confirm. Single files can be saved as `.md`, `.html` and `.svg`; `.css` and `.js` come in the zip |

Each visitor gets their own private team: nothing one person does online is seen by anyone else.

To change the bundled example run, copy a run from `data/runs/` to `web/src/online/sample-run.json` (with screenshot paths starting `shots/`) and its images to `web/public-online/shots/<runId>/`.

---

## Switching to real Claude agents

**First, check the wiring for free:** `npm run dry-run:claude` runs a whole project through the real-Claude code path against a fake Claude API on your machine. It needs no key, costs nothing, and sends nothing to Anthropic. The fake answers the way the real API does (streamed replies, thinking blocks, tool calls, prompt-cache usage, and one "overloaded" error the SDK has to retry). It checks every request against the rules current models enforce, and prints PASS or exactly what broke. The run's files go to a temporary folder, so your workspace and team notes are untouched.

Then:

1. Get an API key from the [Anthropic Console](https://console.anthropic.com) (API usage is paid per token).
2. Copy `.env.example` to `.env` and set:

   ```env
   BRAIN=claude
   ANTHROPIC_API_KEY=your-key-here
   CLAUDE_MODEL=claude-haiku-5-5
   ```

3. Save `.env`. The server restarts by itself (or restart `npm run dev`), and the badge in the top bar changes from **Simulated** to **Claude**.

Nothing else changes. Each agent gets its own system prompt (role, personality, team rules) and its own set of tools: `send_message`, `write_file`, `read_file`, `list_files`, `read_memory`, `write_memory`, `update_brand`, `handoff`, `request_approval` and `finish_task`. Iris also gets `look_at_page`, which returns the screenshots to the model as images along with the measurements, so Iris judges the page by what it actually looks like. Every tool call becomes a visible event, and file writes go through the same sandbox. Replies are streamed (so writing a whole file can't time out), and each agent's prompt is cached between its turns, which makes repeat turns much cheaper.

**Model choice.** Pick the model for each run in the top bar, next to the budget. Every agent in that run uses it, and your browser remembers the choice. `CLAUDE_MODEL` in `.env` is only the starting choice.

| Model | Price per million tokens (input / output) | Good for |
|---|---|---|
| Haiku 5.5 | $0.10 / $0.50 | Trying things out cheaply |
| Sonnet 5.5 | $2 / $10 | Noticeably better sites; a good default for real runs |
| Opus 5.5 | $4 / $20 | Stronger still |
| Fable 5.1 | $10 / $50 | Anthropic's most capable model; slower turns and the highest cost |

Raise the budget before an Opus or Fable run: a budget sized for Haiku will pause the run early. In simulated mode the picker also works: the cost meter estimates what the run would cost on that model. The model list and prices come from `server/pricing.json`. You can also set `CLAUDE_EFFORT` (`low`, `medium`, `high`, `xhigh` or `max`) to trade quality for cost; leave it unset for each model's default. To test a model's wiring for free: `npm run dry-run:claude -- claude-opus-5-5`.

**Keep costs under control.** Start with a small budget (for example $0.25) and watch the meter. You can also set a spending limit in the Anthropic Console. Screenshots are the biggest single input: a desktop screen is about 1,400 tokens and a phone screen about 450, and Iris looks at up to four of each per review (at most two reviews per run).

`.env` is git-ignored. The key is only read from the environment and never logged or sent to the browser.

---

## How it works

```
Browser (React)  <-- WebSocket: events / commands -->  Node server
   reducer(events) -> UI                               Orchestrator (pipeline, gates, pause, budget)
                                                         -> Brain.think(agent, task)  (Simulated | Claude)
                                                         -> Workspace sandbox (./workspace)
                                                         -> MemoryStore (data/project-memory.json)
                                                         -> RunLogStore (data/runs/*.json)
```

- **One event stream.** Everything that happens (messages, file writes, status changes, usage, approvals) is a typed `RunEvent` (`shared/types.ts`). The UI is a pure reduction over that list (`web/src/state/reducer.ts`), which is why replay is just "feed the saved events back in".
- **Swappable brain.** `Brain.think(ctx)` is an async generator that yields `AgentEvent`s and returns a `TaskResult` (`server/brains/types.ts`). `server/brains/index.ts` picks the implementation from `BRAIN`.
- **The pipeline** (`server/orchestrator.ts`): kickoff, design, design gate, build, build gate, security review with a fix loop, polish, visual review with a fix loop, QA testing with a fix loop, docs, final gate, wrap-up. Boss comments are routed between steps and while waiting at a gate.
- **The simulated brain** (`server/brains/simulated.ts`) is scripted but honest. The security review and QA checklist really scan the files on disk, the visual review really opens the page in a browser and reports what it measures, comments really change the brand in memory, and the engineer really checks memory for past lessons. (In simulated mode Iris goes by the measurements; only a real model can also judge the screenshots by eye.)
- **The camera** (`server/screenshot.ts`) launches a headless browser for each look, serves the workspace to it from a made-up origin (`http://site.test`), scrolls through once so fade-ins have run, then captures each screen and runs the measurements in the page.

In real-Claude mode Quinn still can't open a browser, so Quinn tests by reading the files and tracing what a user would experience. Iris covers how the page looks.

### Project layout

```
server/
  index.ts            HTTP + WebSocket server
  hub.ts              command handling (shared with the online version)
  orchestrator.ts     the run pipeline
  brains/             Brain interface, simulated brain, Claude brain, prompts
  sim/project.ts      page generator used by the simulated brain
  sim/diagrams.ts     the simulated team's diagrams (page map, how it works)
  sandbox.ts          workspace file access (path checks)
  screenshot.ts       Iris's headless browser: screenshots and measurements
  look.ts             what Iris measured, as findings and text
  memory.ts           shared team memory
  runlog.ts           saved runs for replay
  pricing.json        model prices
shared/               types, agent definitions, templates, validation
web/src/              React UI (3D studio and 2D office, panels, reducer, replay)
  online/             the online version's in-page runtime and example run
  office/three/       3D: robots, people, the building, rooms, desks, city, effects, screens
scripts/              dev helpers: start the UI once the API is up, and the Claude dry run
workspace/            the project the agents build (created at runtime)
data/                 memory and run logs (created at runtime)
```

---

## Customizing

### Update pricing
Edit `server/pricing.json`. Prices are US dollars per million tokens, with `cacheRead` and `cacheWrite` for prompt-cache tokens (if left out, they default to 0.1x and 1.25x the input price). Add an entry for any model you set in `CLAUDE_MODEL`.

### Add a new agent
1. Add the id to `AGENT_IDS` in `shared/types.ts` (and `WORKER_IDS` if it sits at a desk).
2. Add its name, role, color, personality and look in `shared/agents.ts`.
3. Give it a desk in both offices:
   - **3D:** add it to `WORKERS3` and `DESKS3` in `web/src/office/three/layout3d.ts` (keep the desk on the team carpet, roughly x -11 to 5 and z -5 to 3; the rooms around it are in `interior.ts`). Give it role gear in `addGear()` in `web/src/office/three/robot.ts` (and, for the People style, `addAccessories()` in `avatar.ts`).
   - **2D:** add it to `DESKS` and `row()` in `web/src/office/layout.ts`, and to `WORKERS` in `web/src/office/Office.tsx`.
4. Give it tools in `AGENT_TOOLS` in `server/brains/claude.ts`.
5. Add a step for it in the pipeline in `server/orchestrator.ts`, plus a task prompt in `server/brains/prompts.ts`. For simulated mode, add a matching case in `server/brains/simulated.ts`.

Quinn, the QA tester, and Iris, the art director, were added exactly this way, so search the code for `qa` or `visual` to see a complete example.

### Add a template
Add an entry to `shared/templates.ts`, and for simulated mode a spec in `specFor()` in `server/sim/project.ts`.

### Settings (`.env`)

| Variable | Default | Meaning |
|---|---|---|
| `BRAIN` | `simulated` | `simulated` or `claude` |
| `ANTHROPIC_API_KEY` | | Required for `claude` |
| `CLAUDE_MODEL` | `claude-haiku-5-5` | Model for all agents (also used to price simulated runs) |
| `CLAUDE_EFFORT` | model default | `low`, `medium`, `high`, `xhigh` or `max` (anything else is ignored with a warning) |
| `BUDGET_USD` | `1.00` | Default budget per run |
| `SIM_SPEED` | `1` | Speed up simulated runs (for example `3`) |
| `SERVER_PORT` | `8787` | Backend port |
| `AGENTOFFICE_STATE_DIR` | the project folder | Where `workspace/` and `data/` live (the dry run points it at a temporary folder) |

---

## Security notes

- Agents can only read and write inside `workspace/`. Paths are normalized and checked: no `..`, absolute paths, hidden files, symlinks, or unusual file types, with a size cap.
- The preview runs in a sandboxed iframe (scripts allowed, no same-origin access to the app).
- Iris's browser only sees the workspace files, served from a made-up origin. Every other request (other sites, WebSockets) is blocked, service workers and downloads are off, and a page that hasn't rendered within 45 seconds is closed.
- Every WebSocket command is validated, and connections from other websites are refused. The server only listens on `127.0.0.1`.
- The API key stays in `.env` on the server.

## Known limitations

- The real-Claude mode has not been run against the live API yet (it was built without a key). `npm run dry-run:claude` proves the wiring works end to end against a fake API that enforces the real API's rules, but it can't tell you how good the agents' work is. Expect some prompt tuning on the first real runs.
- Everything in 3D (robots, building, furniture, city) is built from shapes in code, and every surface texture (concrete, wood, stone, carpet, facades) is drawn in code too. There are no imported models or image files.
- The 3D scene has not been tested on a wide range of graphics hardware. It draws about 400 times a frame (including shadows and the reflective floor) and lowers its own quality if frames get slow. To check it on your machine, run `npm run dev`, open the browser console and type `__office3d.bench()`: it prints the milliseconds one frame takes (under 16 is smooth at 60 frames a second).
- The website on the hologram screen is a real page laid over the 3D scene, so if you rotate the camera to an unusual angle, a robot passing in front of it won't hide it.
- One run at a time. Restarting the server ends the active run (its log is kept for replay).
- Iris's contrast check can't measure text on gradients or images (the report counts those, and a real model judges them from the screenshots). Pages longer than four screens are shown as the first three plus the bottom.
- Screenshots are kept in `data/screenshots/` (roughly 100 to 300 KB per review) and are never deleted automatically.
- Simulated mode understands a fixed set of feedback words (colors, darker or lighter, bigger or smaller headings, rounder or sharper, serif or sans or mono, playful or professional). Other comments are recorded as preferences and acknowledged, but don't change the files.
