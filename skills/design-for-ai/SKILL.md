---
name: design-for-ai
description: Read and implement UI screens, reusable components, and user flows exported by Design for AI (`flow.md` and `flow.json`). Activate when building screens, navigation, or components from a Design for AI specification.
---

# Design for AI — Flow & Wireframe Implementation Skill

Use this skill whenever the project contains a `flow.md` or `flow.json` exported from **Design for AI** (for example in `docs/`, `design/`, or `.design-for-ai/exports/`).

## 1. How to Read the Spec
1. Start with `flow.md` for a high-level view of:
   - **Section 1 — Reusable Components:** Shared UI components, their base type, props hints, and every screen that uses them.
   - **Section 2 — User Flows (Grouped):** Flow groups representing user journeys, each containing ordered screen placements, top-to-bottom UI blocks, and explicit transitions (screen-level or block/button-level).
   - **Section 4 — Open Questions:** Unresolved product decisions.
2. Consult `flow.json` whenever you need exact IDs (`screenId`, `placementId`, `componentId`, `sourceBlockId`) or programmatic mapping.

## 2. Implementation Rules
- **Build Reusable Components First:** Before coding individual screens, implement every component listed in **Section 1** once in the shared components directory so screens reuse them instead of duplicating markup.
- **Respect Shared Screens (`Shared screen · Nx placements`):** When the same `Screen ID` appears in multiple Flow Groups, build **one** screen/route and handle placement-specific `State` labels (e.g., `Empty State`, `Error`, `Guest`) via state/props rather than duplicating the screen file.
- **Implement Exact Transitions:**
  - Solid transitions represent the primary happy path.
  - Dashed transitions (`alternative/error path`) represent fallback, validation, guest, or error routes — make sure both happy and fallback paths are wired.
  - When a transition specifies `From "<Block Label>"`, attach navigation/action directly to that button or interactive block.
- **Stop & Surface Open Questions:** Before inventing behavior for anything marked `[OPEN QUESTION]` in Section 4 (or attached to a screen you are about to build), briefly flag those open questions to the user or confirm sensible defaults.
- **Preserve Block Order & Purpose:** Implement each screen's UI blocks in top-to-bottom structural order, honoring any block-level implementation notes.
