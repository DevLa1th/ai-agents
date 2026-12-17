# How changes are made

1. **Issue first.** Every change starts as an issue: a *Change request* for planned work, a *Defect* for a bug (templates in `.github/ISSUE_TEMPLATE`).
2. **Branch.** `feat/…`, `fix/…`, `ci/…`, `docs/…` from `main`. `main` is protected: nobody pushes to it directly.
3. **Pull request.** Use the template and link the issue (`Closes #12`). The title follows [Conventional Commits](https://www.conventionalcommits.org) (`feat:`, `fix:`, `ci:`, `docs:`, `test:`, `chore:`), because pull requests are squash-merged and the title becomes the commit on `main`.
4. **Checks.** These must pass before merging:
   - *Build, test, SonarQube gate*: type check, unit tests with coverage, build, SonarQube Cloud analysis, then the gate in `quality-gate.json`;
   - *Docker image and scan*: the image builds, does not run as root, has no fixable HIGH/CRITICAL vulnerabilities and answers its health check;
   - *Dependency review*: no new dependency with a HIGH or CRITICAL vulnerability;
   - *Conventional PR title*.
5. **Review.** One approving review from another group member (code owners in `.github/CODEOWNERS`).
6. **Release.** Versions follow semantic versioning; each release gets a tag (`v0.1.0`, `v1.0.0`) and an entry in `CHANGELOG.md`.

## Defect lifecycle (GitHub Projects board)

New → Triaged (severity and priority labels set) → In progress → In review (pull request open) → Verified (checks green, fix confirmed) → Closed, or Rejected with a reason.

| Severity | Meaning |
|---|---|
| S1 critical | A run cannot start, or data or the API key is exposed |
| S2 major | A feature fails and there is no workaround |
| S3 minor | A feature fails but there is a workaround |
| S4 trivial | Cosmetic |

Priority: P1 fix now, P2 this week, P3 later.
