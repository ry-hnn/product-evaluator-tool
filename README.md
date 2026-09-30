# AI Product Evaluator

Decision-support tool that helps business owners, operations managers, and consultants
understand a business process and decide where workflow changes, automation, AI assistance,
or human judgment belong.

**Status:** Phase 1 · Step 1 — product shell only (no AI, data, or auth).

## Run

```bash
npm install
npm run dev
```

## Structure

- `src/styles/tokens.css` — design tokens (color, type scale, spacing, radius, motion, layout)
- `src/components/` — shell (AppShell, Sidebar, TopBar, NavItem, ProgressSteps) and primitives
  (Button, Card, Badge, StatusIndicator, PageHeader, Section, EmptyState, PreviewSkeleton)
- `src/pages/` — Evaluation start state + placeholder states for Process Map, Opportunities, Action Plan
- `src/navigation.ts` — nav destinations, evaluation steps, placeholder evaluation context
