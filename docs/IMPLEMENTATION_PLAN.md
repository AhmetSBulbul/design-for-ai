# Design for AI — Implementation Plan

This document outlines the monorepo architecture and phased delivery plan for v1.0 based on `docs/PRD.md`.

---

## 1. Repository Structure

```text
design-for-ai/
├── AGENTS.md                   # Repository-wide guidelines for AI coding agents
├── CONTRIBUTING.md             # Open-source contributor guide
├── docs/
│   ├── PRD.md
│   ├── IMPLEMENTATION_PLAN.md
│   └── assets/                 # SVG logo and light/dark showcase screenshots
├── packages/
│   └── shared/                 # Shared TypeScript types, Zod schemas, layout engine, canvas actions, exporters
├── apps/
│   ├── server/                 # Local Node.js (Hono) server: Project CRUD, exports, cross-platform CLI adapters & SSE
│   └── web/                    # Vite + React + Tailwind + React Flow studio with EN/TR i18n
├── skills/
│   └── design-for-ai/
│       └── SKILL.md            # Companion skill for external AI coding agents
├── data/                       # Local v1 project storage (gitignored)
│   └── projects/
└── package.json                # Root workspace scripts (`npm run dev`, `build`, `typecheck`)
```

---

## 2. Implementation Phases

### Phase 1: Workspace Skeleton & Shared Schemas
- Configure npm workspaces (`packages/shared`, `apps/server`, `apps/web`).
- Implement Zod schemas (`Project`, `FlowGroup`, `Screen`, `ScreenPlacement`, `UIBlock`, `FlowEdge`, `ComponentDef`, `NoteItem`) and `CanvasAction` engine (`applyCanvasActions`) in `packages/shared`.
- Build local Hono server (`apps/server`) with project CRUD (`./data/projects/<slug>/project.json`), automatic export persistence, and CLI binary detection.

### Phase 2: Infinite Canvas, Flow Grouping & Linked Screens
- Integrate React Flow (`@xyflow/react`) + Zustand store with Undo/Redo history and debounced auto-save.
- Build custom canvas nodes:
  - `FlowGroupNode` (resizable titled frame)
  - `ScreenNode` (mobile/web wireframe chrome, block-level outgoing handles, drag-and-drop block target)
  - `StickyNoteNode` (canvas notes & open questions)
- Support **Linked Screen Instances** (repeat screen across flows) and **Detach** (clone into independent screen).
- Implement drag-to-reparent screens into/out of Flow Groups, edge styling (`solid`/`dashed`), and an Excalidraw-inspired floating bottom toolbar.

### Phase 3: Wireframe Blocks, Component Library & Open Questions
- **Left Panel:** UI Block palette (drag-and-drop or click-to-add), Reusable Component catalog (create, promote, usage counter, canvas highlight), and Open Questions tracker (quick resolve + camera focus).
- **Right Panel — Inspector:** Context-aware editor for Project, FlowGroup, Screen/Placement, UIBlock, FlowEdge, and NoteItem.

### Phase 4: Local AI Companion (`agy` & `claude`)
- Implement `CliProvider` adapter architecture:
  - `AntigravityCliProvider` (`agy -p ... --output-format stream-json --disable-slash-commands --mode plan`)
  - `ClaudeCodeProvider` (`claude -p ... --output-format stream-json --verbose`)
  - Extensible slot for `CodexProvider` (v1.5).
- Stream responses via SSE to `AiCompanionPanel`, validate extracted `json:canvas-actions` with Zod, apply to canvas, and offer one-click Undo.

### Phase 5: Export, Companion Skill & Internationalization (i18n)
- Deterministic `flow.md` + `flow.json` export modal (preview, copy, download, auto-saved path).
- Companion coding agent skill at `skills/design-for-ai/SKILL.md`.
- Type-safe English (`en`) and Turkish (`tr`) i18n dictionary across the entire UI with zero hardcoded copy.

---

## 3. v1.0 Verification Checklist

- [x] Single-command local startup (`npm run dev`) starts both server and web studio.
- [x] Flow groups auto-expand to contain tall screens, and linked screen instances + block-level flow arrows work smoothly.
- [x] Reusable components can be created, promoted, applied, and highlighted across screens.
- [x] Open questions list jumps camera focus directly to targets on click.
- [x] Local Antigravity CLI (`agy`) streams live responses (folding raw JSON actions into a collapsible status card) and applies structured canvas actions with Undo support.
- [x] Cross-platform CLI resolution and process cleanup implemented for macOS, Linux, and Windows.
- [x] Clean `flow.md` + `flow.json` export and `skills/design-for-ai/SKILL.md` are generated.
- [x] Full English (`en`) and Turkish (`tr`) i18n with zero hardcoded UI text.
