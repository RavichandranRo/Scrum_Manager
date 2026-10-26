# ScrumMan – refactor rules (Phase 1)

Goal: split src/App.jsx into modules with ZERO behavior or visual change.

- Move code verbatim. Do not rename, reformat, "improve", or fix anything.
- Do not change any JSX, className, state logic, API calls, effects, or text.
- Do not add dependencies. Do not touch Backend_Files/.
- Always write complete files. Never use "rest unchanged" placeholders.
- One extraction per task. After each: run `npm run build`, report errors.
- If something is ambiguous (shared state, circular import), stop and ask.
- Keep file extension .jsx for anything containing JSX.
- Use named exports for components, except views, which use default exports.
