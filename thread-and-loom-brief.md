# Thread & Loom — master brief (from the user, 2026-11-09)

Saved verbatim so a separate session can build it. This is the user's university project brief, not part of AgentOffice.

```
=========================================================
MASTER BRIEF — "THREAD & LOOM" ANIMATED CLOTH STORE
One codebase. Three university briefs. All output as code/text.
=========================================================

MISSION
Build ONE real, running e-commerce web app for a clothing store.
Must look stunning. Heavy animation. At least 6 working features.
This single project must satisfy THREE course briefs at once:
  - SQA / Software Quality (603490)
  - Software Architecture & Design (603405)
  - Agile DevOps (603406)

HARD RULE: ANYTHING THAT IS NOT CODE, STILL COME BACK AS CODE/TEXT.
  - Docs  -> Markdown files (.md) in the repo.
  - UML / diagrams -> PlantUML AND Mermaid source blocks (plain text).
  - Plans, logs, matrices -> Markdown tables.
  - No image-only deliverables. Give the source so I can render it.
  - Every file is written to the repo, ready to commit.

TECH STACK (fixed)
  - React + TypeScript + Vite
  - Tailwind CSS + shadcn/ui  (components live in /components/ui)
  - State: Zustand (cart, wishlist, auth)
  - Animation: Framer Motion + CSS. Lots of it.
  - Mock backend: local JSON + a small Node/Express API (dockerized)
  - Must include the provided component product-rail-gallery.tsx
    in /components/ui and use it as the homepage hero clothing rail.

THE 6+ FEATURES (all must actually work)
  1. Animated product catalog: grid + live search + filter by
     size/color/category, animated card reveals and hover.
  2. Hero clothing rail (use product-rail-gallery.tsx) with
     front/back garment turn animation on the landing page.
  3. Product detail page: front/back/side view, size picker,
     add-to-cart with motion feedback.
  4. Cart + Wishlist: add/remove/update qty, animated drawer,
     persisted in localStorage.
  5. Checkout flow: address + mock payment, order summary,
     animated success screen. (No real money, mock only.)
  6. Auth: register / login / logout, protected account page.
  7. Order history + account page (counts toward extra feature).
  8. (Stretch) Admin: add/edit/delete products.

QUALITY TARGETS (ISO/IEC 25010 — used by all 3 courses)
  - NFR1 Performance: search results render < 2s.
  - NFR2 Usability: core flow (browse -> cart -> checkout) < 5 clicks.
  - NFR3 Security: no secrets in repo, input validation, auth guard.
  - NFR4 Maintainability: SonarQube quality gate passes.
  - NFR5 Reliability: CI build + tests green before merge.
  - NFR6 Compatibility: responsive mobile + desktop.

=========================================================
AGENT ASSIGNMENTS
=========================================================

[ADA — PROJECT LEAD]
  - Own the merged backlog. Keep all 3 briefs mapped to one plan.
  - Produce: /docs/00-project-plan.md
      * feature list -> which course deliverable each feeds
      * week-by-week schedule (10 weeks)
      * Scrum setup: 3 sprints, roles rotate (PO, Scrum Master, Devs)
  - Produce: /docs/agile/backlog.md
      * product vision, 5 core user stories, product backlog
      * Definition of Ready + Definition of Done
      * Kanban board as a Markdown table (To Do/Doing/Done)
  - Keep /docs/ai-log.md : every agent prompt logged
    (# | date | who | prompt | AI suggestion | keep/change/reject | reason).
    ALL THREE briefs require this AI log. Do not skip it.

[IRIS — ART DIRECTOR]
  - Define the visual language: palette, type scale, spacing,
    motion principles. Luxury, modern, lots of whitespace.
  - Produce: /docs/design/art-direction.md + /src/styles/theme.css
    (Tailwind theme tokens as real CSS variables).
  - Approve every animation for taste and consistency.

[MIRA — DESIGNER]
  - Build the UI behavior doc (Course 603405, Phase 2):
    /docs/design/02-ui-behavior.md
      * every screen, what the user can do, where it leads
      * wireframes as ASCII or Mermaid flow (text, not images)
  - Build the real screens in React with heavy Framer Motion:
    landing (rail hero), catalog, product, cart drawer, checkout,
    auth, account. Page transitions + micro-interactions.
  - Wire product-rail-gallery.tsx into the homepage with real items.

[KAI — ENGINEER]
  - Scaffold the repo (Vite + TS + Tailwind + shadcn CLI).
    If /components/ui does not exist, create it and explain why
    (shadcn convention). Drop product-rail-gallery.tsx there.
  - Build all 6+ features end to end (state, routing, mock API).
  - Produce the DESIGN-AS-CODE deliverables for Course 603405:
      /docs/design/01-analysis.md
        FR1..FRn (necessary, unambiguous, singular, verifiable),
        NFR1..NFR6, constraints, use case model, domain model.
      /docs/design/03-detailed-design.md
        detailed class diagram, operation signatures (TypeScript),
        pseudocode for 2-3 key ops (search, addToCart, checkout),
        ONE design pattern (e.g. Strategy for pricing/Observer for cart),
        NFP design mapping table, traceability matrix
        (FR -> use case -> component -> classes -> operations).
  - ALL UML as PlantUML AND Mermaid text blocks inside those .md files:
    use case, class, sequence (main flows), state (order lifecycle),
    component/package diagram.
  - Dockerize: Dockerfile + docker-compose.yml (web + api).

[REX — SECURITY]
  - Threat model the app: /docs/security/threat-model.md.
  - Enforce: no secrets committed, .env.example only, input validation,
    auth route guards, dependency scan.
  - Add security scanning step to CI (e.g. npm audit / Trivy on image).
  - Map findings to NFR3.

[QUINN — QA TESTER]
  - Own Course 603490 (SQA) deliverables, as code/text:
      /docs/sqa/sqa-plan.md       (IEEE 730 style + SCM/config mgmt)
      /docs/sqa/test-strategy.md   (levels, types, GQM goal-question-metric)
      /docs/sqa/defect-workflow.md (states + Mermaid state diagram)
      /docs/sqa/metrics.md         (what we measure, PDCA improvement loop)
      /docs/sqa/audit-report.md    (fill after a CI run)
  - Write real tests: unit (Vitest) + component (Testing Library)
    + one e2e happy path (Playwright) for browse->cart->checkout.
  - Set up SonarQube config + quality gate. Report coverage.

[OLLIE — DOCS]
  - /README.md : what it is, stack, how to run, how to run tests,
    how to build the Docker images, feature list with screenshots refs.
  - /docs/devops/technical-doc.md (Course 603406):
      architecture of pipeline, environments, deploy steps,
      telemetry/logging plan, rollback.
  - /.github/workflows/ci.yml : CI pipeline
      install -> lint -> test -> build -> docker build -> scan
      -> SonarQube -> (deploy stage stub for Azure/AWS).
  - Keep every doc cross-linked. Keep docs in sync with code.

=========================================================
DEFINITION OF DONE (for the whole project)
=========================================================
  - App runs with: npm install && npm run dev
  - docker compose up starts web + api
  - All 6+ features work and are animated
  - product-rail-gallery.tsx used on the homepage
  - CI pipeline file present and passing locally
  - Every course doc exists in /docs AS MARKDOWN
  - Every diagram present as PlantUML + Mermaid text
  - AI log filled in
  - No secrets in the repo

START ORDER
  1. Ada: plan + backlog + repo structure decision.
  2. Kai: scaffold repo, add shadcn, drop in the rail component.
  3. Iris + Mira: theme + screens.
  4. Kai: features + design docs.
  5. Quinn + Rex: tests, SQA docs, security, CI, SonarQube.
  6. Ollie: README + devops docs, keep everything synced.
Each agent: log your prompts to /docs/ai-log.md. Output files, not talk.
=========================================================
```
