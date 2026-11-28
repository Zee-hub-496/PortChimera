---
inclusion: always
---

# "Go to next": how a new session continues

The owner starts new sessions often and may only type "go to next", "next", "continue" or "what now". This file says what to do. Do not ask the owner to explain the project again: everything is in the repository.

## Steps

1. **Orient (2 minutes).** Read `docs/TRACKER.md` (the single list of work), `docs/V2_PLAN.md` section "START HERE", the "Current state" block in `docs/DAILY_PROGRESS.md`, and `.kiro/steering/09-kiroween-execution.md` and `10-project-state.md`. Check `git branch --show-current` and `git log --oneline -3`. Run `node scripts/progress.mjs --next` (it needs only Node, no install) to get the next item on the critical path.
2. **Check the branch.** Before committing, fetch and check whether the pull request of the current branch is already merged (`gh api repos/Zee-hub-496/PortChimera/pulls?state=all&per_page=5`). If it is merged, start a new branch from `origin/main`. Never commit to `main` directly. The owner merges.
3. **Act on the next item.**
   - If it is marked `(agent)`: do it, test it as far as the sandbox allows, and say plainly what could not be run.
   - If it is marked `(owner)`: give the owner short, numbered, plain steps with commands in separate blocks (PowerShell on Windows, `D:\KIRO\PortChimera`), say what result to send back, and meanwhile do the first later `(agent)` item that does not depend on it.
   - Tell the owner at the start which item you picked and why, in one or two sentences.
4. **Record.** Mark the item in `docs/TRACKER.md` (`[x]`, `[~]`, `[ ]` or `[-]` with a reason), run `node scripts/progress.mjs --write` so the bars in `docs/TRACKER.md` match (a test fails otherwise; progress numbers belong only in the tracker, never in the README), add a row to the session log in `docs/V2_PLAN.md`, and update the "Current state" block in `docs/DAILY_PROGRESS.md`. Run `npx prettier --check .`, `npm run scan:secrets` and the tests that can run.
5. **Open a pull request** with `gh api` (never `gh pr`), with an honest "not verified" list. Tell the owner the link and what to do next.

## Rules that always apply

- Only the owner's runs count as PASS for anything on a real machine or on the deployed site. The sandbox has no npm and cannot reach GDELT, EIA, Gemini, Supabase, Render, Vercel or a browser. Use PASS, FAIL and NOT TESTED, never "should work".
- Never ask for a key in chat, never print one, never commit one. Use only synthetic data in demos and tests: the free Gemini tier may be read by Google.
- Do not rename anything that Supabase, Render or Vercel depend on (repository name, package names, directories, environment variable names, URLs, build and start commands).
- Deadline: Dec 4, 2026, 2:00 PM PT. Aim to submit by Dec 3 evening. The 2.0 feature freeze is Dec 2 evening: after that only fixes, docs and the submission. If any step of the demo path is unreliable at the freeze, the owner records the fallback script (original app) in `docs/DEMO.md`.
- Scripted text replacements fail silently when Prettier has reformatted the text: assert that the search text exists and re-read the file after editing. Temporary files in the sandbox do not survive between commands.
- Keep answers short and plain. Give the owner the next action first.
- **The README describes ONE product.** Never describe it as "the original app" and "version 2.0", never add progress bars, percentages, a roadmap or a "planned" section to it, and never give features version labels. Work status lives only in `docs/TRACKER.md`.
