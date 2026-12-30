# dotminos: agent guidelines

Static web app that generates unlimited domino-region puzzles, playable on desktop and phone.
Never use the name "Pips", NYT artwork, NYT copy or NYT puzzles anywhere in the repo.

## Way of working

- `ROADMAP.md` holds the steps. One step is one branch and one PR, without a separate spec.
- The agent that didn't build the step reviews the PR. Only the owner approves and merges.
- Make technical choices yourself when `ROADMAP.md` and this file leave them open, and list them in the PR.
- Every PR says in plain language what the owner can try and how, which tests were run, and whether any existing test was changed and why.
- The server agents (Jonesy and Peely) never change `.github/`, `CODEOWNERS`, the deploy files or repo settings. If a step needs that, they say so in the PR and leave it to the owner. A local agent only does so when the owner asks.
- New ideas go in the PR description, not in the code.

## Game rules

- The board is a connected set of grid cells, divided into regions. The tray holds exactly enough dominoes to cover the board.
- Dominoes come from one double-six set (28 tiles), so a puzzle never contains the same domino twice.
- A domino covers two adjacent cells and may span two regions. Each half counts only for the region it lies in.
- Every cell belongs to exactly one region, and every region has exactly one rule:

| Rule        | Satisfied when                   |
| ----------- | -------------------------------- |
| `sum n`     | pips add up to exactly n         |
| `less n`    | pips add up to less than n       |
| `greater n` | pips add up to more than n       |
| `equal`     | all pips are the same (2+ cells) |
| `notEqual`  | all pips differ (2+ cells)       |
| `free`      | always                           |

- The game is won when all dominoes are placed and every rule holds. Validate the rules, never compare with the stored solution.

## Architecture

- SvelteKit 3, Svelte 5 runes, TypeScript strict, Tailwind 4, `adapter-static`, pnpm, `just`, lefthook. The app lives in the repo root.

```text
src/lib/engine/      pure TypeScript: no Svelte, DOM, Date or Math.random
src/lib/worker/      thin Web Worker around the generator
src/lib/state/       runes classes, collaborators injected through the constructor
src/lib/components/  UI, data through props
src/routes/          pages
```

### Puzzles are reproducible

- The puzzle ID is `<generatorVersion>-<difficulty>-<seed>` and lives in the URL. The same ID gives the same puzzle in every browser.
- All randomness comes from a seeded RNG passed as an argument.
- Generator limits are counted in solver steps, never in milliseconds. A time limit makes results depend on device speed.
- Any change that alters the output for an existing ID bumps `generatorVersion`. IDs from another version show a message with a button for a new puzzle.
- Every puzzle has exactly one solution. Two solutions count as the same when every cell holds the same pip value, even if the dominoes lie differently.

### Hosting

- Static files in an `nginx-unprivileged` container: GitHub Actions, image on GHCR, Tailscale and SSH to `retail-row`, proxied by `battle-bus`.
- Only files under `/_app/immutable/` are cached long term. HTML, the service worker and the manifest are always revalidated, otherwise installed apps get stuck on an old version.
- Every merge to `main` goes live. The owner's approval of the PR is the release approval.

## Quality rules

- Test first for everything in `engine/` and `state/`: write the test, show it fails for the right reason, commit it, then implement.
- A bug fix starts with a failing regression test.
- Never loosen, skip or delete a test to get to green. If a test is wrong, stop and report why.
- Unit tests: Vitest, `*.test.ts` next to the source. E2E: Playwright, `*.e2e.ts`, against the production build.
- E2E tests grow with every step. They use fixed puzzle IDs and get the solution by importing the solver. No retries to hide flakiness, no fixed waits.
- E2E projects: desktop Chromium, desktop WebKit, one Android and one iPhone profile. Offline tests run in Chromium only.
- Coverage threshold for `src/lib/engine/`: 90% lines and branches, enforced by Vitest.
- Max 300 lines per file.
