# Changelog

## 0.1.0

- First release: dashboard in a VS Code tab or the browser.

## 0.2.0

- Select Google Key File command, first-run prompt, Get Started walkthrough, clearer Sheet error messages.

## 0.2.1

- Overview image on the Marketplace page.

## 0.2.2

- Fix the broken overview image (absolute image URL).

## 0.3.0

- Fixed ports per project service, with Start and Stop (Linux, macOS, Windows); a busy port blocks the start and names its owner.
- Servers modal on every project card, with `localhost` links for running servers.
- Turn Claude plugins on or off per project from the dashboard.
- New card buttons, live tab icon (green dot while a server runs) and an accent colour picker.

## 0.3.1

- New extension icon and a new overview screenshot.

## 0.3.2

- Fix: FastAPI services now start with the project's own `.venv`/`venv` uvicorn instead of a global one.

## 0.3.3

- Projects stay listed after Claude Code deletes their old transcripts (30-day cleanup); projects already emptied are recovered from their folder name.
- GitHub (or GitLab/Bitbucket) button on each project card and detail page, taken from the git remote.

## 0.3.4

- Subagent worktrees (`.claude/worktrees/agent-*`) no longer show as separate projects; their sessions count under the parent project.

## 0.3.5

- Fix: requirements are read from the Sheet tab that has `id` and `status` columns (a tab named Requirements first), not always the first tab. A Sheet whose first tab is project notes no longer shows "No requirements".
