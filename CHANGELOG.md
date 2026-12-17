# Changelog

All notable changes, newest first. The format follows [Keep a Changelog](https://keepachangelog.com) and versions follow [Semantic Versioning](https://semver.org).

## [Unreleased]

### Added
- Unit tests (Vitest) for command validation, the workspace sandbox, cost math, team memory, settings and the UI event reducer, with a coverage report.
- Quality pipeline in GitHub Actions: type check, tests with coverage, build, SonarQube Cloud analysis and the quality gate in `quality-gate.json`.
- Docker image (multi-stage, non-root, health check) and `docker-compose.yml`; the pipeline scans the image with Trivy and checks the running container.
- Dependabot, dependency review, Conventional Commits check on pull request titles.
- Change control: CODEOWNERS, pull request template, defect and change request issue forms, `CONTRIBUTING.md`.

### Fixed
- `ws` upgraded to 8.23.3: 8.22.0 let a client exhaust the server's memory with pong responses (GHSA-37g9-w4hg-h9qr, #8).
- The quality-gate script no longer builds request URLs or log lines from the scanner report: the server is fixed and ids are URL-encoded (3 vulnerabilities found by SonarQube Cloud on the first analysis, #11).
- The image installs Debian security updates and drops npm and corepack, which it never runs (the image scan found a vulnerable `tar` inside npm).

### Changed
- The server reads `HOST` (default `127.0.0.1`) so it can listen inside a container.
- `tsx` is a runtime dependency, because `npm start` runs the server with it.
