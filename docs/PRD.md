# Design for AI — Product Requirements Document (PRD)

**Version:** v1.0 (MVP)  
**Architecture:** Local-First, Open-Source Web Application  
**Focus:** Web & Mobile UI Wireframe + User Flow Planning  
**Localization:** English (`en`) & Turkish (`tr`)

---

## 1. Problem & Vision

### Problem
When building products rapidly with AI coding agents (Antigravity, Claude Code, Codex):
- It is hard to see **all user flows together** from a bird's-eye view.
- Explaining UI layouts, reusable components, and button-level transitions **purely in text** introduces ambiguity.
- Undecided design questions from brainstorming get lost in scattered notes.

### Vision
**Design for AI** is a local-first open-source studio where software engineers plan web and mobile interfaces as structured **wireframes + user flows** before writing code, accelerate diagramming through a **local CLI-powered AI Companion**, and export specs in a format coding agents can execute accurately.

---

## 2. Target User & Core Workflow

1. **Create a Project:** Start a new web, mobile, or hybrid project in the local workspace.
2. **Brainstorm with AI Companion:** Describe the product idea in the side chat; let the local CLI create initial flow groups, screens, UI blocks, transitions, and open questions automatically.
3. **Refine Visually on One Infinite Canvas:**
   - Wrap journeys into titled, color-coded **Flow Groups**.
   - Arrange simple **UI Blocks** inside Mobile or Web screen frames.
   - Mark shared UI pieces as **Reusable Components**.
   - Draw screen-to-screen or button-to-screen **Flow Arrows** with action labels and happy/fallback styles.
   - Attach **Notes & Open Questions** wherever decisions remain open.
4. **Export & Build with Coding Agents:** Export structured **Markdown (`flow.md`) + JSON (`flow.json`)** and pair them with `skills/design-for-ai/SKILL.md`.

---

## 3. v1.0 Scope

### 3.1. Project Storage & Portability
- **v1 (Central Local Directory):** All projects live under `./data/projects/<project-slug>/` for frictionless iteration.
- **v2 Readiness (Self-Contained Layout):** Every project directory is fully self-contained (`project.json`, `exports/flow.md`, `exports/flow.json`) so projects can later be moved directly into target repositories (`.design-for-ai/`) and indexed via a central `~/.design-for-ai/registry.json`.

### 3.2. Single Infinite Canvas & Flow Grouping
- **Zoom-Out / Zoom-In Model:** Zoom out to see complete user journeys; zoom in to inspect and edit screen-level wireframe blocks.
- **Flow Groups (Sections):** Titled, resizable, color-coded frames wrapping related screens. Moving a group moves its child screens together.
- **Mobile & Web Screens + Screen Repetition:**
  - Dedicated Mobile and Web frame chrome with optional route paths.
  - **Linked Instances:** The same canonical screen can appear in multiple flow groups with placement-specific state labels (e.g., *Error State*, *Empty State*), or be detached into an independent screen copy.
- **Flow Edges (Transitions):**
  - Connect screen-to-screen or directly from any UI block (e.g., a specific button) to a target screen.
  - Supports labels, conditions, and `solid` (primary path) vs `dashed` (alternative/error path) styles.

### 3.3. Simple Wireframe UI Blocks
Fast, low-friction primitive set:
- **Layout:** `header`, `nav`, `sidebar`, `section`, `modal`
- **Content & Actions:** `button`, `input`, `card`, `list`, `text`, `image`, `badge`, `state`
- Each block supports a label, AI implementation note, and optional reusable component link.

### 3.4. Reusable Components
- Promote any block to a **Reusable Component** (e.g., `ProductCard`, `AppHeader`, `PrimaryButton`).
- Drag or insert components from the Left Panel onto any screen.
- Track usage counts and highlight every screen using a selected component on the canvas.
- Exported specs list components separately so coding agents build shared components once and reuse them.

### 3.5. Notes & Open Questions
- Attachable to Flow Groups, Screens, Placements, or placed freely as canvas Sticky Notes.
- Three statuses: `note`, `open_question`, and `resolved`.
- Dedicated **Questions** tab in the Left Panel lists all open questions with one-click resolve and camera focus on the canvas.

### 3.6. Local AI Companion (CLI Adapters)
- **Zero Token Scraping:** Invokes officially installed, user-authenticated CLIs via Node.js `child_process` and streams responses over SSE.
- **v1 Providers:**
  - **Antigravity CLI (`agy`)** *(default)*
  - **Claude Code (`claude`)**
  - *(Extensible adapter layer prepared for **Codex CLI (`codex`)** in v1.5.)*
- **Structured Canvas Operations:** AI responses include a validated `json:canvas-actions` batch applied directly to the canvas with full **Undo/Redo** support.

### 3.7. Export, Companion Skill & i18n
- **Auto-Export:** Saves `exports/flow.md` and `exports/flow.json` on every save/export, with preview, copy, and download in the UI.
- **Companion Skill:** `skills/design-for-ai/SKILL.md` instructs external coding agents how to consume exported specs.
- **i18n:** Complete English (`en`) and Turkish (`tr`) localization with zero hardcoded UI copy.

---

## 4. Data Model (`project.json`)

```ts
interface Project {
  schemaVersion: '1.0';
  id: string;
  slug: string;
  name: string;
  description: string;
  platform: 'web' | 'mobile' | 'both';
  createdAt: string;
  updatedAt: string;

  flowGroups: FlowGroup[];          // Titled flow frames
  screens: Record<string, Screen>;  // Canonical screen definitions & wireframe blocks
  placements: ScreenPlacement[];    // Canvas placements (enables linked screen reuse)
  edges: FlowEdge[];                // Screen/Block -> Screen transitions
  components: ComponentDef[];       // Reusable component catalog
  notes: NoteItem[];                // Notes & open questions
}
```

Separating `screens` from `placements` allows a single canonical screen to appear across multiple flow groups without duplication while preserving clear semantics for AI exports.

---

## 5. Roadmap (Post-v1.0)

### v1.5
- **Codex CLI (`codex`)** provider adapter.
- **Code-to-Flow:** Analyze an existing codebase to auto-generate screens and user flows.
- Richer Balsamiq-inspired wireframe styling options.

### v2.0+
- **Repo-Embedded Storage + Global Registry:** Store project specs directly inside target repos (`.design-for-ai/`) with a unified project launcher (`~/.design-for-ai/registry.json`).
- **MCP Server:** Expose live canvas state and actions to coding agents via Model Context Protocol.
- **Additional Modes:** System architecture diagrams and AI agent workflow visualizers.

---

## 6. Tech Stack

| Layer | Technology |
|---|---|
| **Monorepo** | TypeScript + npm workspaces (`packages/shared`, `apps/server`, `apps/web`) |
| **Frontend** | Vite + React + TypeScript + Tailwind CSS + Lucide Icons |
| **Canvas Engine** | React Flow (`@xyflow/react`) |
| **State & History** | Zustand (with Undo/Redo stack & debounced auto-save) |
| **Local Backend** | Node.js + Hono (`child_process` CLI runner + SSE streaming + local FS) |
| **Validation** | Zod (shared schemas for `project.json` and AI `CanvasAction`) |
| **Local AI CLIs** | `agy` (Antigravity CLI), `claude` (Claude Code) |
