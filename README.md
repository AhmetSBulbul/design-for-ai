<div align="center">
  <img src="docs/assets/logo.svg" alt="Design for AI Logo" width="88" height="88" />
  <h1>Design for AI</h1>
  <p>
    <strong>Local-first wireframe &amp; user flow studio that turns visual flows into AI-ready specs — with a built-in CLI AI companion.</strong>
  </p>

  <p>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-4f46e5.svg?style=flat-square" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/TypeScript-5.8-3178c6.svg?style=flat-square" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Canvas-React%20Flow-6366f1.svg?style=flat-square" alt="React Flow" />
    <img src="https://img.shields.io/badge/Mode-Local--First-10b981.svg?style=flat-square" alt="Local-First" />
    <img src="https://img.shields.io/badge/i18n-EN%20%7C%20TR-f59e0b.svg?style=flat-square" alt="i18n EN/TR" />
  </p>

  <p>
    <a href="#why-design-for-ai">Why</a> ·
    <a href="#key-features">Features</a> ·
    <a href="#how-it-works">How It Works</a> ·
    <a href="#local-ai-cli-providers">CLI Providers</a> ·
    <a href="#quick-start">Quick Start</a> ·
    <a href="#export--coding-agent-skill">Export &amp; Skill</a> ·
    <a href="#roadmap">Roadmap</a>
  </p>

  <br />

  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshot-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/screenshot-light.png" />
    <img src="docs/assets/screenshot-light.png" alt="Design for AI Studio Screenshot" width="100%" />
  </picture>
</div>

---

## Why Design for AI?

Building apps quickly with AI coding agents is easy until screens and user journeys start piling up:

- **Hard to see the big picture:** Text prompts hide how screens, fallback states, and user journeys connect.
- **Repeated boilerplate:** Without explicit reusable components, coding agents duplicate headers, cards, and buttons across screens.
- **Lost open questions:** Undecided product choices during brainstorming get buried in chat history instead of staying visible on the screen they belong to.

**Design for AI** gives you one calm, infinite canvas to map **web & mobile wireframes and user flows** before coding — co-edited with your existing local AI CLI subscriptions and exported as structured specs coding agents can execute reliably.

---

## Key Features

| Capability | What It Does |
|---|---|
| **Infinite Canvas + Flow Groups** | Wrap user journeys inside titled, resizable, color-coded flow frames. Zoom out for the full journey; zoom in to edit screen blocks. |
| **Linked Screen Instances** | Reuse the same screen across multiple flows as linked references (with placement-specific state labels) or detach into an independent copy. |
| **Simple Wireframe Blocks** | Drag-and-drop UI primitives (`header`, `nav`, `button`, `input`, `card`, `list`, `modal`, `state`, etc.) onto Mobile or Web screen frames. |
| **Reusable Component Tracking** | Promote any block to a shared component, drag it across screens, track usage counts, and highlight every screen using it in one click. |
| **Block-Level Flow Arrows** | Connect screen-to-screen or directly from any button/block to a target screen with labels, conditions, and primary (`solid`) vs fallback (`dashed`) styles. |
| **Notes & Open Questions** | Attach notes and unresolved open questions to screens, groups, or sticky notes — click any open question in the sidebar to focus the canvas straight onto it. |
| **Local CLI AI Companion** | Chat side-by-side to generate flow groups, screens, blocks, arrows, components, and open questions automatically — with full **Undo / Redo** (`Cmd/Ctrl+Z`). |
| **AI-Ready Export + Skill** | Auto-saves structured `flow.md` and `flow.json` specs and ships with a ready-to-use `SKILL.md` for coding agents. |
| **Light/Dark Theme & i18n** | Built-in Light & Dark themes and instant **English (`EN`) / Turkish (`TR`)** language switching. |

---

## How It Works

```mermaid
flowchart LR
  A["Visual Canvas\n(Flow Groups, Screens, Blocks, Notes)"] <-->|"Live JSON Actions\n(Undoable)"| B["Local AI Companion\n(agy / claude via CLI)"]
  A -->|"Auto-Save"| C["project.json\n(Single Source of Truth)"]
  C -->|"Deterministic Export"| D["flow.md + flow.json"]
  D -->|"Paired with SKILL.md"| E["AI Coding Agent\nBuilds Exact UI & Flows"]
```

---

## Local AI CLI Providers

Design for AI runs **100% locally** and invokes your officially installed CLI tools as local subprocesses — **no token scraping, no third-party cloud relay, no extra API billing required.**

| Provider | CLI Command | Status |
|---|---|---|
| **Antigravity CLI** | `agy` | Supported (Default) |
| **Claude Code** | `claude` | Supported |
| **Codex CLI** | `codex` | Planned (v1.5) |

> Manual canvas drawing, reusable components, open questions, and Markdown/JSON export work even without any AI CLI installed.

---

## Quick Start

### Prerequisites
- **OS:** macOS, Linux, or Windows
- **Node.js** `>= 20`
- *(Optional, for AI Companion)* Sign in once to a supported local CLI (`agy` or `claude`) in your terminal.

### Install & Run

```bash
git clone https://github.com/AhmetSBulbul/design-for-ai.git
cd design-for-ai
npm install
npm run dev
```

- **Web Studio:** `http://localhost:5173`
- **Local Backend API:** `http://localhost:3001`
- **Local Project Data (v1):** `./data/projects/<project-slug>/`

---

## Export & Coding Agent Skill

Every save and export automatically writes two files inside `./data/projects/<project-slug>/exports/`:

- **`flow.md`** — Token-efficient, human- and AI-readable specification organized into Reusable Components, Grouped User Flows, Screen Blocks, Transitions, and Open Questions.
- **`flow.json`** — Complete Zod-validated schema for tooling or programmatic inspection.

Pair the exported spec with **[`skills/design-for-ai/SKILL.md`](./skills/design-for-ai/SKILL.md)** in your target project so your coding agent automatically:
1. Implements shared **Reusable Components** first instead of duplicating UI markup.
2. Builds shared screens once and handles placement-specific states via props/state.
3. Wires both **primary (solid)** and **fallback/error (dashed)** transitions from exact UI blocks.
4. Flags unresolved **`[OPEN QUESTION]`** items before making assumptions.

---

## Tech Stack & Workspace Layout

```text
design-for-ai/
├── apps/
│   ├── web/        # Vite + React 19 + TypeScript + Tailwind CSS v4 + React Flow + Zustand
│   └── server/     # Node.js + Hono local API, filesystem storage, CLI adapters & SSE streaming
├── packages/
│   └── shared/     # Zod schemas, deterministic CanvasAction engine, Markdown/JSON exporters
├── skills/
│   └── design-for-ai/SKILL.md
└── docs/
    ├── PRD.md
    └── IMPLEMENTATION_PLAN.md
```

---

## Roadmap

- **v1.0 (Current)**
  - [x] Infinite canvas with Flow Groups, Mobile/Web wireframes & Linked Screen Instances
  - [x] Simple UI blocks, Reusable Components & Open Questions tracker
  - [x] Local CLI AI Companion (`agy` & `claude`) with SSE streaming & Undo/Redo
  - [x] Auto-exported `flow.md` + `flow.json` & companion `SKILL.md`
  - [x] English (`EN`) & Turkish (`TR`) localization + Light/Dark themes
- **v1.5 (Next)**
  - [ ] **Codex CLI (`codex`)** provider adapter
  - [ ] **Code-to-Flow:** Scan an existing codebase to generate screens and user flows automatically
  - [ ] Richer Balsamiq-inspired wireframe components
- **v2.0**
  - [ ] Repo-embedded `.design-for-ai/` storage + central `~/.design-for-ai/registry.json` project launcher
  - [ ] Built-in **MCP Server** for live coding-agent read/write access
  - [ ] System architecture & AI agent workflow diagram modes

---

## License

Released under the [MIT License](./LICENSE).
