# ScrumMan – redesign rules

Stack: React 19, Vite (rolldown), Tailwind CSS v4, Lucide, Recharts, ExcelJS.
Backend (Backend_Files/) is out of scope. Never change API contracts.

## Design work
- ui-ux-pro-max: palette, type, UX and chart guidance.
- design-taste-frontend: use the APP/DASHBOARD route (not the marketing-page
  route). Audit in the browser before changing a screen.
- Internal daily-use tool: dense, calm, scannable, fast. Low motion.
  Colour is spent on data and status. Tabular numerals for hours/counts.
- Every change must work in all five themes (Midnight, Emerald, Ocean,
  Purple, Sunset) and at phone width.
- No new dependencies or animation libraries without asking.

## Do not change
- Standup submit windows, ADMIN/MEMBER checks, PIN auth, audit-log writes,
  LocalStorage backup, Jira detection (TaskTextWithJira), API calls.

## Workflow
- One view/component per task. Plan before editing.
- Always write complete files. No "rest unchanged" placeholders.
- After edits: npm run build, then report errors.
