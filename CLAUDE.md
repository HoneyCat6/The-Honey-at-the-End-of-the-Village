# Madu Hujung Kampung

A cosy 3D browser game about raising kelulut bees and reopening a flooded kampung. Solo project by Shelly. The full specification is `PRD.md`. Read only the sections a task needs.

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Local server |
| `npm run build` | Production build |
| `npm test` | Vitest unit tests |
| `npm run test:e2e` | Playwright browser tests |
| `npm run balance` | Pacing simulation, compare with PRD 6.8 |
| `npm run check` | Type check, lint, unit tests and build |

A task is done only when `npm run check` passes. If it changes something on screen, also run it and look at a screenshot at desktop size and at 360 px wide.

## Current milestone

**M7 built.** The automated exit tests for M4a to M7 pass. Still open: the fun check M3 (skipped for now, PRD decision 11), a check on a real phone, and Shelly's edit of the dialogue. Update this line when an exit test in PRD section 11 passes. Do not build features from later milestones.

## Architecture rules

- `src/sim` holds the game rules. It must never import Three.js, touch the DOM, or read the real clock.
- All numbers live in `src/data`. No balance numbers inside logic.
- Randomness comes only from `src/sim/rng.ts`. Never use `Math.random()` in rules.
- Input sends commands, commands change state, rendering and UI only read state.
- The end-of-day order in PRD 6.9 is fixed. Changing it needs approval.
- All player-facing text lives in `src/data` with a key, Malay first.
- No physics engine, UI framework, backend, login or analytics.
- Ask before adding any dependency. Say why it is needed and how much it adds to the download.

## Saves

- Any change to the save format needs a new version number, an upgrade function and a test that loads an old save.
- Treat imported files as untrusted: 200 KB limit, schema check, and never touch the current save until the check passes.
- Show the player name with `textContent`, never `innerHTML`.

## Originality

- Dusun Tok Wan is the inspiration only. Never fetch, read or copy its code, text, models, music or numbers.
- Make all models and sound in code. Do not add downloaded assets without asking.

## Tone and content

- Dialogue is warm, natural Malay, at most 90 characters a line. Mark new lines as drafts for Shelly to edit.
- Nothing can hurt the sun bear, and it never hurts the player.
- Facts about kelulut shown to players need a source. If unsure, leave the fact out.

## Working with Shelly

- For anything touching more than three files, show a short plan first.
- Change balance numbers only with before and after output from `npm run balance`.
- Commit finished work straight to `main` in small commits and push it. This deploys the public site, so `npm run check` and `npm run test:e2e` must pass first. Never force-push.
- End each milestone with a plain explanation of what was built, how it works and what to test by hand.
- If a PRD rule is unclear or contradicts another, stop and ask. When a decision changes, update `PRD.md` in the same commit.
