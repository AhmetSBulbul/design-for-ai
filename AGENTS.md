# AGENTS.md — Engineering Guidelines for AI Coding Agents

This file defines repository-wide standards for AI coding agents (Antigravity, Claude Code, Codex, etc.) working on **Design for AI**.

> If a gitignored `AGENTS.local.md` exists in the repository root, read it as well for maintainer-specific local workflow preferences.

---

## 1. Project Overview & Architecture

**Design for AI** is a local-first, open-source web studio for planning web & mobile UI wireframes and user flows, co-edited via locally installed AI CLIs and exported as AI-ready specs.

### Monorepo Layout (`npm workspaces`)
- `packages/shared/` (`@design-for-ai/shared`) — **Single source of truth** for Zod schemas (`Project`, `FlowGroup`, `Screen`, `ScreenPlacement`, `UIBlock`, `FlowEdge`, `ComponentDef`, `NoteItem`), `CanvasAction` engine (`applyCanvasActions`), starter templates, and deterministic Markdown/JSON exporters.
- `apps/server/` (`@design-for-ai/server`) — Local Node.js + Hono server handling local filesystem project storage (`./data/projects/<slug>/`), auto-exports (`exports/flow.md`, `exports/flow.json`), CLI provider adapters, and SSE streaming (`/api/ai/chat`).
- `apps/web/` (`@design-for-ai/web`) — Vite + React 19 + TypeScript + Tailwind CSS v4 + React Flow (`@xyflow/react`) + Zustand studio with Undo/Redo and EN/TR localization.
- `skills/design-for-ai/SKILL.md` — Companion skill for external coding agents consuming exported specs.
- `docs/` — `PRD.md`, `IMPLEMENTATION_PLAN.md`, and README assets (`docs/assets/`).

---

## 2. Core Engineering Standards

### Open-Source English Standard
- All **code, identifiers, comments, error messages, documentation, and git commit messages** MUST be written in clear, idiomatic **English**.
- Follow **Conventional Commits** (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`, `test:`).
- Never commit personal file paths, API keys, OAuth tokens, or local user project data (`data/projects/` is gitignored).

### Strict Internationalization (i18n — Zero Hardcoded UI Copy)
- Never hardcode user-facing strings directly inside `apps/web/src/` components.
- Add every UI string to **`apps/web/src/i18n/en.ts`** and its exact counterpart to **`apps/web/src/i18n/tr.ts`**.
- `tr.ts` is type-checked against `TranslationSchema` derived from `en.ts`; keep 100% key parity.

### Data Model & Storage Invariants
- Keep canonical screen definitions (`screens`) separate from canvas instances (`placements`) so linked screen repetition across flow groups continues to work cleanly.
- Keep each project directory under `data/projects/<slug>/` **self-contained** (`project.json`, `exports/flow.md`, `exports/flow.json`) to preserve v2 portability into target code repositories (`.design-for-ai/`).
- Validate all persisted project payloads and AI `CanvasAction` batches with Zod schemas from `@design-for-ai/shared`.

### Local AI CLI Provider Rules
- All AI integrations live behind `CliProvider` in `apps/server/src/providers/`.
- **Official CLI subprocesses only:** Invoke user-installed binaries (`agy`, `claude`, and future `codex`) via `child_process.spawn`. Never scrape, reverse-engineer, or store provider OAuth tokens.
- Always use the cross-platform helpers in `apps/server/src/providers/processUtils.ts` (`spawnCliProcess`, `killProcessTree`) so macOS, Linux, and Windows clean up grandchild processes properly on abort or timeout.
- Keep AI Companion prompt instructions tool-free (text + fenced `json:canvas-actions` block only) so chat interactions mutate canvas state through validated, undoable `CanvasAction` operations.

---

## 3. Verification Before Finishing Changes

Run both checks from the repository root after every meaningful change:

```bash
npm run build && npm run typecheck
```

- Ensure `packages/shared`, `apps/server`, and `apps/web` all build and typecheck cleanly.
- If modifying `packages/shared` schemas, `applyCanvasActions`, or exporters, verify that `flow.md` and `flow.json` output remain valid and well-structured.
- Update `docs/PRD.md`, `docs/IMPLEMENTATION_PLAN.md`, or `README.md` when adding user-facing features or changing architecture.
