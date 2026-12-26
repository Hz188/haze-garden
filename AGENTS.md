<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project Charter (haze-garden)

- **Stack**: Next.js (App Router, TypeScript, Tailwind CSS v4), syncing live from the user's public Heptabase whiteboard (`src/lib/heptabase/`).
- **Key directories**:
  - `src/app/`: routes (`/`, `/notes`, `/garden`, `/timeline`, `/activity`, `/series`, `/about`, `/feed.xml`)
  - `src/components/`: UI & Heptabase renderers (`HeptabaseRenderer.tsx`, `StackedGarden.tsx`, `MindMapViewer.tsx`, `ActivityHeatmap.tsx`, `CommandSearch.tsx`, `Navbar.tsx`)
  - `src/lib/heptabase/`: public whiteboard fetch, AST parser, types
  - `.agents/skills/`: Emil Kowalski UI/design-engineering & animation skills (load on demand when polishing UI, layout shift, motion, or visual taste)
- **Verification before finishing any change**:
  - Run `npm run lint && npm run build` and confirm zero errors.
  - For visual/UI changes, capture desktop (1440px) and mobile viewports and inspect before presenting.
- **Safety**: Never publish private Heptabase notes, credentials, or `.env*` secrets into the repository.
