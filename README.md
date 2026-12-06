# Design for AI

A **local-first, open-source, AI-friendly wireframe and user flow planning studio** for web and mobile applications.

Plan screens, user journeys, reusable components, and open product questions on an infinite canvas — collaborate with your local AI CLI subscriptions (`agy`, `claude`) to generate flows conversationally, and export clean Markdown + JSON specs ready for coding agents.

## Features (v1.0)
- **Single Infinite Canvas + Flow Grouping:** Wrap user journeys inside titled, color-coded flow frames. Zoom out for the full journey, zoom in for wireframe block details.
- **Linked Screen Instances:** Reuse the same screen across multiple flows as linked references (with placement-specific state labels) or detach into independent copies.
- **Simple Wireframe Blocks & Reusable Components:** Drag-and-drop UI primitives onto mobile or web screens, promote blocks into reusable components, and highlight every screen using a component in one click.
- **Notes & Open Questions:** Track undecided product questions right on screens, groups, or sticky notes, and jump straight to any question on the canvas.
- **Local AI Companion:** Powered by your locally installed CLI subscriptions — **Antigravity CLI (`agy`)** and **Claude Code (`claude`)** (extensible adapter architecture for **Codex CLI** in v1.5). Streaming chat applies validated canvas operations with full Undo/Redo support.
- **AI-Ready Export + Companion Skill:** Automatically exports `flow.md` and `flow.json` and includes a ready-to-use coding agent skill at `skills/design-for-ai/SKILL.md`.
- **Multi-Language UI (i18n):** Full English (`EN`) and Turkish (`TR`) interface support with one-click switching.

## Quick Start

### Prerequisites
- Node.js `>= 20`
- At least one supported local AI CLI signed in (optional for manual drawing):
  - **Antigravity CLI (`agy`)**
  - **Claude Code (`claude`)**

### Run Locally

```bash
npm install
npm run dev
```

- **Web Studio:** http://localhost:5173
- **Local Server:** http://localhost:3001
- **Local Project Data (v1):** `./data/projects/<project-slug>/`

## Documentation
- [docs/PRD.md](./docs/PRD.md) — Product Requirements Document & roadmap
- [docs/IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md) — Architecture & phased implementation plan
- [skills/design-for-ai/SKILL.md](./skills/design-for-ai/SKILL.md) — Companion skill for AI coding agents
