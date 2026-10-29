# AI Product Evaluator

Decision-support tool that helps business owners, operations managers, and consultants
understand a business process and decide where workflow changes, automation, AI assistance,
or human judgment belong.

**Status:** Phase 1 — guided questionnaire, editable process map, and a rule-based evaluation engine Progress is saved in the browser (this device only). No LLM, backend, or auth.

## Run

```bash
npm install
npm run dev      # start the app
npm test         # evaluation engine tests (Vitest)
npm run build    # type-check and production build
```

## Structure

- `src/styles/tokens.css` — design tokens (dark console theme: color, type, spacing, radius, motion, layout)
- `src/navigation.ts` — assessment flow (Setup → Answers → Process Map → Evaluation); drives sidebar, header status, footer stepper
- `src/components/` — shell (AppShell, AppHeader, Sidebar, FlowFooter) and primitives (Panel, Button, Card, Badge, Field, TextArea, ChoiceGroup, Toggle, EmptyState, …)
- `src/project/` — project setup state (name, process type, business goal)
- `src/conversation/` — guided questionnaire: question config, reducer, UI
- `src/processMap/` — process map: sample steps, reducer, step cards, step details editor, and `draftFromDescription.ts` (drafts steps from the Q2 answer)
- `src/evaluation/` — evaluation engine (pure TypeScript, no React) and the Evaluation screen
  - `calibration/` realistic scenarios (plus hold-outs) checked against a consultant's expected recommendations
  - `text.ts` keyword rules, `evaluateStep.ts` per-step classification, `evaluateProcess.ts` summary and prioritization, `evaluation.test.ts` tests
- `src/persistence/` — saves and restores the assessment in browser storage; Start new assessment and demo loading
- `src/report/` — client-facing assessment report (print / Save as PDF), with draft detection and file naming
- `src/brand.ts` — product name, in one place
- `src/theme.ts` — light / dark mode (header toggle, remembered on this device); light colors are in `tokens.css`
- `src/pages/` — Home, New Assessment, Questionnaire

## Evaluation engine

Each process step is classified as **Automate**, **AI Assist**, **Keep Human**, or **Investigate** using transparent keyword rules on the step's name and description, informed by the questionnaire answers. Missing information is reported and lowers confidence; it is never filled in. Confidence counts the gaps in the evidence (0 = high, 1 = medium, 2+ = low). Opportunities are ranked by ordered categories (impact, confidence, feasibility, risk), not scores, and nothing estimates savings. The full rules are documented in `src/evaluation/evaluateProcess.ts` and in the app under "How this evaluation works".
