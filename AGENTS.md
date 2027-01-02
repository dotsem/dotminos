# dotminos: agent guidelines

Static web app that generates unlimited domino-region puzzles, playable on desktop and phone.
Never use the name "Pips", NYT artwork, NYT copy or NYT puzzles anywhere in the repo.

## Way of working

- `ROADMAP.md` holds the steps. One step is one branch and one PR, without a separate spec.
- The agent that didn't build the step reviews the PR. Only the owner approves and merges.
- Make technical choices yourself when `ROADMAP.md` and this file leave them open, and list them in the PR.
- Every PR body follows `.github/pull_request_template.md`, with every section filled in. `gh pr create --body` and other tools skip the template, so copy it yourself.
- Before a PR is opened or updated, `just verify` passes and its result is in the PR. If CI fails anyway, fix the cause before asking for a review.
- Anything visible gets desktop and phone screenshots in the PR, taken and checked with the `screenshots` skill in `.agents/skills/`.
- The reviewer checks out the branch, runs `just verify`, tries the "Try it" section and compares the screenshots with the running app. Reading the diff alone is not a review.
- The server agents (Jonesy and Peely) never change `.github/`, `CODEOWNERS`, the deploy files or repo settings. If a step needs that, they say so in the PR and leave it to the owner. A local agent only does so when the owner asks.
- New ideas go in the PR description, not in the code.

## Commands

- `nix develop` (or direnv) gives Node, pnpm, `just` and working browsers. Run a single command with `nix develop -c just verify`.
- `just install` once per clone, it also installs the git hooks. `just` lists everything else.
- While working, run only what the change touches: `just test src/lib/engine`, `just e2e --project=iphone`.
- `just verify` runs everything CI requires, except the container tests. Those need Docker: `just e2e-container`.
- Port 4173 taken by another agent: set `E2E_PORT`. Never turn on `reuseExistingServer`, it can test someone else's build.
- A failed E2E test leaves a trace and a screenshot in `test-results/`. Read those before changing code.
- Hooks: a commit formats, lints and scans for secrets, a push also type checks and runs the unit tests. They load the nix shell themselves, so they also work from an editor. Never bypass them with `--no-verify`.
- `@playwright/test` and `pnpm` match the versions in `flake.lock`. Bump them together.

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
src/
  lib/                shared code only
    engine/           pure TypeScript: no Svelte, DOM, Date or Math.random
      generator/      imported from outside through its index.ts only
    components/ui/    general elements such as button and dialog, data through props
    state/            state used by more than one page, such as settings and saved stats
  routes/
    +page.svelte
    play/             a page with its own components, state and worker next to it
e2e/                  E2E tests and their fixtures
```

- Feature first: components and state live next to their page and move to `src/lib` only when a second page needs them.
- A page never imports from another page's folder, so pages can change or disappear on their own.
- `components/ui` never imports from the engine, state or routes. An element that knows the game belongs to a page.
- The engine is the exception to feature first: always in `src/lib`, and it imports only from itself. Tests, workers and scripts run it without a page.
- State is a runes class in a `*.svelte.ts` file, with collaborators injected through the constructor.
- The Web Worker is a thin wrapper next to the page that uses it (`play/generator.worker.ts`). All generator logic is in `engine/generator`, where unit tests reach it.
- No `types/` or `logic/` folders: types live next to the code that owns them, logic is engine when pure and state otherwise.

### Puzzles are reproducible

- The puzzle ID is `<generatorVersion>-<difficulty>-<seed>` and lives in the URL. The same ID gives the same puzzle in every browser.
- All randomness comes from a seeded RNG passed as an argument.
- Generator limits are counted in solver steps, never in milliseconds. A time limit makes results depend on device speed.
- Any change that alters the output for an existing ID bumps `generatorVersion`. IDs from another version show a message with a button for a new puzzle.
- Every puzzle has exactly one solution. Two solutions count as the same when every cell holds the same pip value, even if the dominoes lie differently.

### Hosting

- Static files in an `nginx-unprivileged` container: GitHub Actions, image on GHCR, Tailscale and SSH to `salty-springs` (staging) and `retail-row` (production), proxied by `battle-bus`.
- Only files under `/_app/immutable/` are cached long term. HTML, the service worker and the manifest are always revalidated, otherwise installed apps get stuck on an old version.
- CI builds the image once, runs the E2E tests against it through `docker-compose.yaml`, and on `main` deploys that same image to staging. A `v*` tag deploys the image of that commit to production, without building again. If it doesn't become healthy, `scripts/deploy.sh` puts the previous version back and the job fails.
- The servers run `scripts/deploy.sh` and `docker-compose.yaml` in a rootless Docker of their own, from a commit pinned in the owner's `nix-config`. Don't set a `logging` driver there: the server picks one that reaches its log collection. A change to either only takes effect after the owner moves that pin, so say so in the PR.
- The Content Security Policy has no `unsafe-inline`: its directives are in `vite.config.ts`, `frame-ancestors` is in `nginx.conf`. A violation is a console error, so every E2E test catches it. Use Svelte's `style:` directive, a `style` attribute is blocked.
- Every merge to `main` goes to `staging-dotminos.dotsem.be`. Only the owner releases: after trying staging, by pushing a `v*` tag on that commit.

## Translations

- Paraglide compiles `messages/en.json` (base) and `messages/nl.json` into `src/lib/paraglide/`. Dev, build, tests and `just check` do this themselves. Never edit or commit the generated folder.
- No hardcoded text a user can see or hear: that includes `aria-label`, `title` and `alt`. The name "dotminos" is a brand name and stays as it is. The title and description in `app.html` stay English, because link previews read them without running JavaScript.
- Add, change or remove a message in both languages in the same change. A missing translation silently shows English, only `messages.test.ts` catches it.
- Keys are flat `snake_case`, `<place>_<purpose>`, like `menu_new_puzzle`. Name what the text is for, not what it says, so the key survives a rewrite.
- Use placeholders and plural variants, never glue sentences together: word order differs per language.
- Call messages by name, `m.menu_new_puzzle()`. `m[key]()` puts every message in the bundle.
- The engine returns data and codes, never sentences. The UI maps each code to a message.
- The language never goes in the URL: a shared link would force the sender's language on someone else. The saved choice wins, then the browser language, then English.
- Paraglide also saves the language it detects on the first visit. After that, only the language switch changes it.
- Changing the language uses `setLocale()` with its default page reload. Texts don't update without one.
- Pages that show messages render in the browser only (`ssr = false` in the root layout). Prerendered HTML is English and would flash before the right language appears.
- The root layout sets `<html lang>` from `getLocale()`, otherwise screen readers pronounce Dutch as English.
- No server hooks, middleware or `reroute`: those exist for a language in the URL or on a server.
- E2E tests select by role and run in English by default. A test for another language sets Playwright's `locale` itself.

## Quality rules

- Test first for everything in `engine/` and every `*.svelte.ts` state file, wherever it lives: write the test, show it fails for the right reason, commit it, then implement.
- A bug fix starts with a failing regression test.
- Never loosen, skip or delete a test to get to green. If a test is wrong, stop and report why.
- Unit tests: Vitest, `*.test.ts` next to the source. E2E: Playwright, `*.e2e.ts`, against the production build.
- E2E tests grow with every step. They use fixed puzzle IDs and get the solution by importing the solver. No retries to hide flakiness, no fixed waits.
- E2E projects: desktop Chromium, desktop WebKit, one Android and one iPhone profile. Offline tests run in Chromium only.
- E2E tests import `test` from `e2e/fixtures.ts`, which fails on console errors, uncaught exceptions and failed requests.
- ESLint enforces engine purity, the import boundaries between folders, the ban on skipped and focused tests, and the file length. `eslint.config.test.ts` proves those rules work. Disable comments have no effect in the engine and in tests.
- Coverage is measured for `src/lib` and `src/routes`. Vitest enforces 90% lines and branches for `src/lib/engine/`.
- Max 300 lines per file.
