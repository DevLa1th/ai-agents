# Traceability matrix (Phase 2)

From each quality objective (QO) and risk (RK) of the group's SQA plan v1 to the metric, the setting that enforces it in
AgentOffice, and the evidence that the setting works. Rows follow section 12 of the plan; "Adapted" means the plan's check is
about the shop (Threadline) and AgentOffice has the nearest equivalent; "N/A" means AgentOffice has no such function.

## 1. Objectives and risks

| Objective / risk | Metric | Plan v1 setting (section 12) | Setting in AgentOffice | Evidence |
|---|---|---|---|---|
| QO1, RK7 (search speed) | M1 p95 search time | k6 threshold, before each release | N/A: AgentOffice has no product search. Kept for the group repository in Phase 3. | – |
| QO2, RK2 (correct amounts) | M2 exact totals | Property test, semgrep rule against float money | Adapted: `tests/cost.test.ts` checks the API cost of each call and the stop at the budget | [green run][green] |
| QO3, RK1 (oversell) | M3 concurrency runs | Concurrency test, 20 runs | N/A: no stock or orders | – |
| QO4, RK3 (no access beyond rights) | M4, M5 | Password-storage and admin-route tests | Adapted: `tests/sandbox.test.ts` (agents cannot write outside `workspace/`), `tests/validate.test.ts` (allow-listed commands only), `tests/config.test.ts` (server stays on 127.0.0.1) | [green run][green] |
| QO4, RK4 (vulnerable dependency, secret in git) | M6 high/critical = 0 | gitleaks, pip-audit, `npm audit --audit-level=high`, Trivy HIGH,CRITICAL | `npm audit --audit-level=high` job; Trivy HIGH,CRITICAL (fixable) on the image; Dependabot and dependency review; GitHub secret scanning with push protection instead of gitleaks; gate QG4 | npm audit failed on vite ([run][audit-fail], [#12][i12]) then passed ([run][green]); Trivy failed on ws and Debian packages ([run][trivy-fail], [#8][i8]) then passed |
| QO5, RK8 (accessibility, layout) | M7, M8 | axe and viewport checks in the Playwright job | Not in the Phase 2 pipeline (deviation, see the note) | – |
| QO6, RK9 (tested, clean code) | M9, M10, M11 | Coverage 80, SonarQube gate, `trace_check` | Gate QG1–QG7 on new code (`quality-gate.json`); coverage counts all of our own code; `trace_check` N/A (no requirement IDs in AgentOffice) | Gate failed on 3 vulnerabilities ([run][gate-fail], [#11][i11]) then passed ([run][green]); [gate tests][gate-tests] |
| QO7, RK5, RK6, RK10 (change control, AI errors, toolchain) | M12, M13 | Branch protection: one review, required checks, no bypass; release checklist | Rulesets on `main`: 5 required checks (branch up to date), 1 approval, approval after the last push, conversations resolved, no force-push or deletion; Conventional PR titles; AI disclosure in the PR template; defect board. Admin may bypass the review only until the second member joins (deviation) | [rulesets][rules]; [PR #7][pr7]; [board][board] |

## 2. Quality gate conditions (plan section 10, on new code)

Each condition is tested one step past its threshold in [`tests/quality-gate.test.ts`][gate-tests] ("QGn fails one step past its threshold").

| Id | Condition | Threshold | Metric | PR #7 value (green run) | Failing evidence |
|---|---|---|---|---|---|
| QG1 | Line coverage on new code | ≥ 80% | `new_line_coverage` | 94.2% (69 lines, 4 uncovered) | unit test; [run][qg1-fail]: PR #16 at 8.3% (12 new lines in untested views), passed after the view tests |
| QG2 | Duplicated lines on new code | ≤ 3% | `new_duplicated_lines_density` | 0% | unit test |
| QG3 | Reliability rating on new code | A | `new_reliability_rating` | A | unit test |
| QG4 | Security rating on new code | A | `new_security_rating` | A | [run][gate-fail]: 3 new vulnerabilities, rating B ([#11][i11]) |
| QG5 | Maintainability rating on new code | A | `new_maintainability_rating` | A | unit test |
| QG6 | New blocker issues | 0 | `new_blocker_violations` | 0 | unit test |
| QG7 | New critical issues | 0 | `new_critical_violations` | 0 | unit test (the S8476 finding of [#11][i11] had a HIGH security impact but MINOR severity, so QG4 caught it, not QG7) |
| QG8 | Security hotspots reviewed (added in Phase 2) | 100% | `new_security_hotspots_reviewed` | 100% | unit test |

## 3. Required checks on `main`

| Check | What fails it | Failing run | Passing run |
|---|---|---|---|
| Build, test, SonarQube gate | type errors, a failing test, a failed gate condition | [50105636242][gate-fail] | [50110897999][green] |
| Dependency audit (npm) | a high or critical advisory | [run 50110459495, audit job][audit-fail] | [50110897999][green] |
| Docker image and scan | a fixable HIGH/CRITICAL in the image, a root user, no health answer | [50102220270][trivy-fail] | [50110897999][green] |
| Dependency review | a pull request that adds a vulnerable dependency | – | [PR #7 checks][pr7-checks] |
| Conventional PR title | a title not in Conventional Commits form | – | [PR #7 checks][pr7-checks] |

## 4. Analyses of `main` (overall code): release v0.1.0, then after defect #17

The gate runs on new code, so findings already in the code did not block the merge of #7. The first analysis of `main`
([pipeline run][main-run], [SonarQube Cloud][main-sonar]) measured them against the plan's overall targets.
Profile: "Sonar way extended" for TypeScript and JavaScript. No rule is deactivated: every rule that fired pointed at code to
fix or to record as debt.

| Metric | Plan v1 target | `main` at v0.1.0 | Action | `main` after [PR #16][pr16] (commit f63cb86) |
|---|---|---|---|---|
| Line coverage | ≥ 80% | 5.0% of 12,330 lines of code | Gap: the agent core is tested, the React views and the 3D office are not. The gate on new code raises it with each change; tests for the views are planned for Phase 3 | 13.0% (view tests added in PR #16) |
| Duplicated lines | ≤ 3% | 0.5% | Met | 0.5% |
| Reliability rating | A | D: 5 bugs (S2871, sort without a compare function) | Defect [#17][i17], fixed in [PR #16][pr16] | A (0 bugs) |
| Security rating | A | B: 1 vulnerability (S8475, unchecked value saved in browser storage) | Defect [#17][i17], fixed in [PR #16][pr16] | A (0 vulnerabilities) |
| Maintainability rating | A | A (78 code smells) | Met | A (75 code smells) |
| Blocker and critical issues | 0 | 0 blocker; 48 critical: 40 cognitive complexity (S3776), 5 S2871, 3 S3735 | S2871 and S3735 fixed in [PR #16][pr16]; the 40 complexity findings are recorded as debt for Phase 3 | 0 blocker; 40 critical, all cognitive complexity (S3776) |
| Security hotspots reviewed | 100% | 100% (no hotspots) | Met | 100% (no hotspots) |

[green]: https://github.com/DevLa1th/ai-agents/actions/runs/50110897999
[audit-fail]: https://github.com/DevLa1th/ai-agents/actions/runs/50110459495/job/154505715170
[gate-fail]: https://github.com/DevLa1th/ai-agents/actions/runs/50105636242
[trivy-fail]: https://github.com/DevLa1th/ai-agents/actions/runs/50102220270
[gate-tests]: ../tests/quality-gate.test.ts
[rules]: https://github.com/DevLa1th/ai-agents/rules
[pr7]: https://github.com/DevLa1th/ai-agents/pull/7
[pr7-checks]: https://github.com/DevLa1th/ai-agents/pull/7/checks
[board]: https://github.com/users/DevLa1th/projects/1
[i8]: https://github.com/DevLa1th/ai-agents/issues/8
[i11]: https://github.com/DevLa1th/ai-agents/issues/11
[i12]: https://github.com/DevLa1th/ai-agents/issues/12
[main-run]: https://github.com/DevLa1th/ai-agents/actions/runs/50117386780
[main-sonar]: https://sonarcloud.io/summary/overall?id=DevLa1th_ai-agents&branch=main
[pr16]: https://github.com/DevLa1th/ai-agents/pull/16
[i17]: https://github.com/DevLa1th/ai-agents/issues/17
[qg1-fail]: https://github.com/DevLa1th/ai-agents/actions/runs/50136479984
