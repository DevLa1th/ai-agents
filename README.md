# Agent Office

Watch a team of AI agents build a software project together, live, on the 42nd floor of a glass tower at night (or in a tiny pixel-art office).

The app itself is laid out like an architect's drawing set: warm paper, ink and hairline rules, a title block across the top, and numbered sheets (A1 the office, A2 the team chat, A3 the live site, A4 notes and costs). The only colour comes from the team. Labels use a DIN-style signage face (Bahnschrift, which ships with Windows; other systems fall back to DIN Alternate or their system font) and the conversation is set in a book serif.

- **Ada** (Project Lead) breaks the goal into tasks and routes your feedback.
- **Mira** (Designer) picks the palette, type and layout, and builds a styled mockup of the page for you to approve.
- **Kai** (Engineer) turns the mockup into the working site (HTML, CSS and JavaScript) and checks it in a real browser.
- **Rex** (Security) reviews the code and blocks it until problems are fixed.
- **Iris** (Art Director) opens the finished page in a real browser, takes screenshots at desktop and phone sizes, measures contrast and layout, and sends Kai concrete fixes.
- **Quinn** (QA Tester) loads the page in a real browser, walks through every feature in the goal, checks links, labels, empty input and the phone layout, and sends bugs back to Kai.
- **Ollie** (Docs) writes the README.

You are the boss. You approve or reject each step (or tick **Auto-approve** to let the team run start to finish), pause anyone, and send comments like "make it darker" that change what the team does next.

How the agents are wired (pipeline, inputs and outputs, APIs) is in [ARCHITECTURE.md](ARCHITECTURE.md). Every prompt is in [agent-prompts.md](agent-prompts.md).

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
Pick a template in the top bar (coffee shop landing page, to-do app, portfolio page) or type your own goal, pick a model, set a budget, and press **Start**. Tick **Auto-approve** if you want the team to go from goal to finished site without stopping at the approval gates.

### Edit a site you already have
Press **Open project** in the top bar and pick the folder that holds your site's `index.html`. The browser may ask you to confirm that you want to upload the folder: it only goes to the app's own server on your computer, nowhere else.

The top bar then shows the project's name and how many files were opened. Type what you want changed (for example "add a dark mode button" or "make the contact form check the email address") and press **Start edits**. The team works on a **copy**: your folder is never changed. When they're done, press **Download** and copy the changed files back into your folder (the run report lists which ones changed). Press **✕** next to the project name to go back to building a new site.

An edit run goes like this: Ada reads the site and plans the change, Mira records how the site already looks (colors, fonts) so nothing drifts, Kai makes the change, Rex, Iris and Quinn check it (and Kai fixes what they find), and Ollie adds a "Changes" section to the README. You approve twice: before the security review, and at the end.

What can be opened:

- Plain websites: `.html`, `.css`, `.js`, plus `.md`, `.json`, `.txt` and `.svg` files. Up to 80 files, 256 KB each and 2 MB in all.
- Images, fonts and other files are left out. The team can't see them, but keeps every link to them, and Iris's browser shows a grey box where a left-out image goes.
- Hidden folders (like `.git`) and `node_modules` are skipped.
- File and folder names inside the project must use English letters, numbers, `-`, `_`, `.` and spaces. Files with other names (Arabic letters, for example) are left out, and the top bar says how many.
- Sites that need a build step (React, TypeScript, Vue, Tailwind's compiler and so on) won't work: the team can only change files the browser runs as they are.

In simulated mode (no API key) the team runs every check on your files and writes what it found to `CHANGES.md`, but doesn't change your code: that needs real Claude.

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

For an edit run, the zip holds your opened files with the team's changes, and the extras (`screenshots/`, `team-notes.md`, `run-report.md`) go in an `agent-office/` folder inside it, so you can unzip it over your own folder without mixing them in. Images and other files that weren't opened aren't in the zip; they're still in your folder.

It works for old runs too: open **Replay**, pick a run, and press **Download**. The zip is built from the recorded run, so it doesn't matter that the `workspace/` folder only keeps the latest run (it's cleared when a new run starts).

### Iris's screenshots
After the polish pass, Iris opens the page in a real headless browser and looks at it screen by screen, at desktop (1280px) and phone (390px) widths. The screenshots appear in **Team chat** (click one to see it full size), followed by what Iris found. Alongside the screenshots, the browser measures what's easy to miss by eye: text below WCAG AA contrast (4.5:1, or 3:1 for large text), anything wider than the phone screen, text under 12px, script errors, broken images and missing files. If something's wrong, Iris sends Kai a numbered list with the fix, Kai fixes it, and Iris looks again.

The page is served to the browser straight from the workspace, and every outside request is blocked, so the site can't reach the internet. Screenshots are kept in `data/screenshots/` so replays can show them.

### 4. You're the boss
- **Approval gates** appear as a card in the chat: design direction, "send to security review?", and final sign-off. **Approve**, or **Reject** with a reason (for example "make it darker" or "use green"). The agent reworks it and asks again. The run waits at each gate until you answer, unless you started it with **Auto-approve** ticked.
- **Comments**: use the box at the bottom of the chat. Send to everyone (Ada routes it to the right person) or to one agent. Visual feedback like *darker, lighter, blue, green, bigger headings, rounder, serif, playful* changes the real files.
- **Pause / Resume** the whole run in the top bar, or one agent with the pause button on their card.
- **Stop** ends the run.

### 5. Shared memory (Team notes)
Agents record brand colors, the tech stack, decisions, **lessons** (mistakes Rex caught) and **boss preferences** in `data/project-memory.json`. They read it before every task.

**Lessons** and your **preferences** carry across runs. Try it: run the coffee shop once (Rex will catch an XSS bug, Iris will catch secondary text faded until it's unreadable, and Quinn will catch a phone-layout bug), then run it again. Kai reads the lessons and gets it right from the start, and Rex, Iris and Quinn notice. Your preferences ("make it darker") are applied automatically to the next project too.

Project notes don't leak between projects: when you start a run with a different goal, the last project's name, brand colors, stack and decisions are cleared, so an old palette can't end up in the new site. Running the same goal again keeps everything.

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

Nothing else changes. Each agent gets its own system prompt (role, personality, team rules, quality bar) and its own set of tools: `send_message`, `write_file`, `read_file`, `list_files`, `read_memory`, `write_memory`, `update_brand`, `handoff`, `request_approval` and `finish_task`. Mira, Kai and Quinn also get `check_page`, which loads the site in a real browser and reports script errors, sideways scrolling, low contrast and missing files, so they fix problems before handing over. Iris gets `look_at_page`, which returns the screenshots to the model as images along with the measurements, so Iris judges the page by what it actually looks like. Every tool call becomes a visible event, and file writes go through the same sandbox. Replies are streamed (so writing a whole file can't time out), and each agent's prompt is cached between its turns, which makes repeat turns much cheaper.

**Model choice.** Pick the model for each run in the top bar, next to the budget. Every agent in that run uses it, and your browser remembers the choice. `CLAUDE_MODEL` in `.env` is only the starting choice.

| Model | Price per million tokens (input / output) | Good for |
|---|---|---|
| Haiku 5.5 | $0.10 / $0.50 | Trying things out cheaply |
| Sonnet 5.5 | $2 / $10 | Noticeably better sites; a good default for real runs |
| Opus 5.5 | $4 / $20 | Stronger still |
| Fable 5.2 | $8 / $40 | Anthropic's most capable model; slower turns and the highest cost |

Raise the budget before an Opus or Fable run: a budget sized for Haiku will pause the run early. In simulated mode the picker also works: the cost meter estimates what the run would cost on that model. The model list and prices come from `server/pricing.json`. Each task sets how hard the model thinks: high for designing, building and reviewing, low for chat and bookkeeping. `CLAUDE_EFFORT` (`low`, `medium`, `high`, `xhigh` or `max`) overrides that for every task. To test a model's wiring for free: `npm run dry-run:claude -- claude-opus-5-5`.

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

In real-Claude mode Quinn loads the page with `check_page` to catch real script errors, then reads the files and walks through each feature the way a user would. Iris covers how the page looks. The full picture, with diagrams, is in [ARCHITECTURE.md](ARCHITECTURE.md).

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
scripts/              dev helpers: start the UI once the API is up, the Claude dry run, and print-prompts.ts (npm run prompts)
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
| `CLAUDE_EFFORT` | set per task | `low`, `medium`, `high`, `xhigh` or `max` for every task (anything else is ignored with a warning) |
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
- **Open project** reads your folder in the browser and sends the files to the local server over the same WebSocket. Every path is checked like an agent's write (no `..`, no absolute paths, only the allowed file types) and the size limits are enforced on the server too. Nothing is written to `workspace/` until you press **Start edits**, and your own folder is never written to.

## Known limitations

- `npm run dry-run:claude` proves the real-Claude wiring works end to end against a fake API that enforces the real API's rules, but it can't tell you how good the agents' work is. Quality depends mostly on the model: Haiku is for trying the app out; use Sonnet or better for real projects.
- The agents build plain HTML, CSS and JavaScript sites (no build step, nothing loaded from the internet). Frameworks like React or Tailwind, and backends, are out of reach for now. The same goes for projects you open with **Open project**.
- An opened project waits in the server's memory until you press **Start edits**. Restarting the server, or starting a different run, forgets it: open the folder again. Reloading the page keeps it, but the file list stays empty until the run starts.
- Everything in 3D (robots, building, furniture, city) is built from shapes in code, and every surface texture (concrete, wood, stone, carpet, facades) is drawn in code too. There are no imported models or image files.
- The 3D scene has not been tested on a wide range of graphics hardware. It draws about 400 times a frame (including shadows and the reflective floor) and lowers its own quality if frames get slow. To check it on your machine, run `npm run dev`, open the browser console and type `__office3d.bench()`: it prints the milliseconds one frame takes (under 16 is smooth at 60 frames a second).
- The website on the hologram screen is a real page laid over the 3D scene, so if you rotate the camera to an unusual angle, a robot passing in front of it won't hide it.
- One run at a time. Restarting the server ends the active run (its log is kept for replay).
- Iris's contrast check can't measure text on gradients or images (the report counts those, and a real model judges them from the screenshots). Pages longer than four screens are shown as the first three plus the bottom.
- Screenshots are kept in `data/screenshots/` (roughly 100 to 300 KB per review) and are never deleted automatically.
- Simulated mode understands a fixed set of feedback words (colors, darker or lighter, bigger or smaller headings, rounder or sharper, serif or sans or mono, playful or professional). Other comments are recorded as preferences and acknowledged, but don't change the files.

## Quality toolchain

[![Quality pipeline](https://github.com/DevLa1th/ai-agents/actions/workflows/quality.yml/badge.svg)](https://github.com/DevLa1th/ai-agents/actions/workflows/quality.yml)

- `npm test` runs the unit tests; `npm run test:coverage` also writes `coverage/lcov.info`.
- `docker compose up --build` runs AgentOffice in Docker on http://localhost:8787 (simulated brain unless `.env` says otherwise).
- Every pull request runs the quality pipeline (`.github/workflows`), and SonarQube Cloud analyses it. The gate in `quality-gate.json` must pass before merging. See `CONTRIBUTING.md` for how changes are made.
