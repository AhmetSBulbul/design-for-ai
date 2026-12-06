# Contributing to Design for AI

Thank you for your interest in contributing to **Design for AI**!

## Development Setup

### Prerequisites
- Node.js `>= 20`
- npm `>= 10`

### Local Run

```bash
git clone https://github.com/AhmetSBulbul/design-for-ai.git
cd design-for-ai
npm install
npm run dev
```

- Web UI: `http://localhost:5173`
- Local Server: `http://localhost:3001`

## Code & Documentation Guidelines

1. **English Everywhere:** Write all code, comments, documentation, PR descriptions, and commit messages in English.
2. **Conventional Commits:** Use clear prefixes such as `feat:`, `fix:`, `docs:`, `refactor:`, `chore:`.
3. **Zero Hardcoded UI Text:** All user-facing UI strings must be added to both `apps/web/src/i18n/en.ts` and `apps/web/src/i18n/tr.ts`.
4. **Shared Schemas First:** Update Zod models and canvas operations in `packages/shared` before wiring UI or server handlers.
5. **Local-First CLI Safety:** New AI CLI adapters (`apps/server/src/providers/`) must invoke official local CLI binaries via subprocess without extracting or storing provider OAuth tokens.

## Adding a New Local CLI Provider

1. Implement `CliProvider` in `apps/server/src/providers/<provider>.ts`.
2. Add the provider ID to `AiProviderIdSchema` in `packages/shared/src/schema.ts`.
3. Register the provider in `apps/server/src/providers/registry.ts`.
4. Ensure subprocess abort/timeout cleanup kills the child process group cleanly.

## Pull Request Checklist

- [ ] `npm run build` passes with zero errors
- [ ] `npm run typecheck` passes with zero errors
- [ ] All new UI strings are localized in both `en.ts` and `tr.ts`
- [ ] Documentation (`README.md` / `docs/`) updated if user-facing behavior changed
