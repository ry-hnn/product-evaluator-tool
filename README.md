# AI Product Evaluator

Decision-support tool that helps business owners, operations managers, and consultants
understand a business process and decide where workflow changes, automation, AI assistance,
or human judgment belong.

**Status:** Phase 1 — shell, guided questionnaire, and an editable process map (sample data, in-memory only). No AI, backend, or auth.

## Run

```bash
npm install
npm run dev
```

## Structure

- `src/styles/tokens.css` — design tokens (dark console theme: color, type, spacing, radius, motion, layout)
- `src/navigation.ts` — assessment flow (Setup → Answers → Process Map → Evaluation); drives sidebar, header status, footer stepper
- `src/components/` — shell (AppShell, AppHeader, Sidebar, FlowFooter) and primitives (Panel, Button, Card, Badge, Field, TextArea, ChoiceGroup, Toggle, EmptyState, …)
- `src/project/` — project setup state (name, process type, business goal)
- `src/conversation/` — guided questionnaire: question config, reducer, UI
- `src/processMap/` — process map: sample steps, reducer, step cards, step details editor
- `src/pages/` — Home, New Assessment, Questionnaire, Evaluation (placeholder)
