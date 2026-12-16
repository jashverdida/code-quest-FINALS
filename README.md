# CODE QUEST: The Loop Mountains

A retro pixel code-tracing quiz for C (if-else, switch, while, do-while, for, 1D arrays).
5 stages × 10 points = 50 points.

## Files
- `index.html`, `style.css`, `script.js`: the whole game (plain static site, no build step)
- `fonts/`: bundled pixel fonts (Press Start 2P, VT323; SIL Open Font License), so nothing loads from outside

## Keys (edit at the top of `script.js` → `CONFIG`)
| Where | Key |
|---|---|
| Stage 1 check | `EIJAY` |
| Stage 2 check | `EIJAY1` |
| Stage 3 check | `EIJAY2` |
| Stage 4 check | `EIJAY3` |
| Stage 5 check | `EIJAY4` |
| Results: free check of all stages | `LOOPS` |

Keys are not case-sensitive.

## Answers
| Stage | Topic | Output |
|---|---|---|
| 1 | If / Else-If / Else | `B12` |
| 2 | Switch + While | `8 11 22 21` |
| 3 | Do-While | `4321 10` |
| 4 | Nested For | `6 11 14` |
| 5 | 1D Arrays | `2 10 14 2 18 4` |

Grading ignores letter case, extra spaces at the ends, and repeated spaces. Spaces *between* values still matter (`432110` ≠ `4321 10`).

## Deploy to Vercel
1. Put this folder in a GitHub repo (or use `npx vercel` inside the folder).
2. On Vercel: **Add New → Project**, then import it. Framework Preset: **Other**. Leave the Build Command and Output Directory empty.
3. Deploy. Vercel serves the files exactly as they are.

## Notes
- Progress is saved in each PC's browser. If a lab PC is refreshed, the team can press **CONTINUE**. Before the next class uses the PC, press **NEW TEAM ↺** on the results screen to clear it.
- Keys and answers are inside `script.js`, so a student who opens DevTools could find them. That's fine for a lab activity, but don't treat them as real security.
