# Changelog

All notable changes, newest first. The format follows [Keep a Changelog](https://keepachangelog.com) and versions follow [Semantic Versioning](https://semver.org).

## [Unreleased]

### Added
- Component tests in jsdom for the model picker, the file lists and both offices (the 3D one without WebGL).
- `docs/traceability.md`: SQA plan v1 objectives and risks to metric, setting and evidence; the first analysis of `main`.

### Fixed
- File lists and the run report sort file names with a compare function, the same way on every machine (#17).
- The model picker stores a model only if the server offers it (#17).

## [0.1.0] - 2026-12-17

First baseline under change control (SQA plan v1, section 7: first green pipeline and quality gate, tag `v0.1.0`). Every change from here on goes through an issue, a pull request, the quality pipeline and a review.

### Added
- Unit tests (Vitest) for command validation, the workspace sandbox, cost math, team memory, settings and the UI event reducer, with a coverage report.
- Quality pipeline in GitHub Actions: type check, tests with coverage, build, SonarQube Cloud analysis, the quality gate in `quality-gate.json` (the eight conditions of SQA plan v1, section 10, on new code) and `npm audit --audit-level=high`.
- Tests for the quality-gate script: every gate condition fails one step past its threshold.
- Docker image (multi-stage, non-root, health check) and `docker-compose.yml`; the pipeline scans the image with Trivy and checks the running container.
- Dependabot, dependency review, Conventional Commits check on pull request titles.
- Change control: CODEOWNERS, pull request template, defect and change request issue forms, `CONTRIBUTING.md`, rulesets on `main` (required checks, one approving review, no force-push).
- SonarQube Cloud with secretless analysis (GitHub OIDC): no stored token.
- Defect board (GitHub Projects) with the lifecycle New, Triaged, In progress, In review, Verified, Closed, Rejected.

### Fixed
- `ws` upgraded to 8.23.3: 8.22.0 let a client exhaust the server's memory with pong responses (GHSA-37g9-w4hg-h9qr, #8).
- `vite` upgraded to 8.4.4: 8.3.4 let a network-exposed development server run remote code (GHSA-p4f5-76q4-ffq7, found by the new npm audit job, #12).
- The quality-gate script no longer builds request URLs or log lines from the scanner report: the server is fixed and ids are URL-encoded (3 vulnerabilities found by SonarQube Cloud on the first analysis, #11).
- The image installs Debian security updates and drops npm and corepack, which it never runs (the image scan found a vulnerable `tar` inside npm).

### Changed
- The server reads `HOST` (default `127.0.0.1`) so it can listen inside a container.
- `tsx` is a runtime dependency, because `npm start` runs the server with it.
- Coverage counts all of our own code (SQA plan section 8); only built and generated files are left out.
- SonarQube Cloud uses the built-in "Sonar way extended" profile for TypeScript and JavaScript (more rules than the default).

[Unreleased]: https://github.com/DevLa1th/ai-agents/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/DevLa1th/ai-agents/releases/tag/v0.1.0
