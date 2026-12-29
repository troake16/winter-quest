# Winter Quest

A phone-first web app for logging a 12-week workout campaign. Plain HTML, CSS and JavaScript, no build step.

- `config.js`: season dates, schedule, quests, XP and exercises. Edit this to change the plan.
- `logic.js`: the rules (XP, catch-up, inn rest, weight and rep changes). `npm test` checks them.
- `sw.js`: offline support. Bump `VERSION` with every release so phones pick up the change.

Logs, weights and measurements stay in the browser on the device. Nothing is uploaded.

Font: Jersey 10 (SIL Open Font License, see `fonts/LICENSE`).
