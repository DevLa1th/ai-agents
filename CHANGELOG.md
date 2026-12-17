# Changelog

All notable changes, newest first. The format follows [Keep a Changelog](https://keepachangelog.com) and versions follow [Semantic Versioning](https://semver.org).

## [Unreleased]

### Added
- Unit tests (Vitest) for command validation, the workspace sandbox, cost math, team memory, settings and the UI event reducer, with a coverage report.
- Quality pipeline in GitHub Actions: type check, tests with coverage, build, SonarQube Cloud analysis and the quality gate in `quality-gate.json`.
- Docker image (multi-stage, non-root, health check) and `docker-compose.yml`; the pipeline scans the image with Trivy and checks the running container.
- Dependabot, dependency review, Conventional Commits check on pull request titles.
- Change control: CODEOWNERS, pull request template, defect and change request issue forms, `CONTRIBUTING.md`.

### Changed
- The server reads `HOST` (default `127.0.0.1`) so it can listen inside a container.
- `tsx` is a runtime dependency, because `npm start` runs the server with it.
