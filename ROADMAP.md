# Roadmap: dotminos

Unlimited domino-region puzzles, playable on desktop and phone, installable and offline.
Lives at `dotminos.dotsem.be`.

The steps, in order. How we work, the game rules and the architecture are in [AGENTS.md](AGENTS.md).

Out of scope: backend, accounts, sync between devices, daily puzzle, leaderboards, hints, app stores.

## Steps at a glance

| Step | What                                  | Built by                 | Needs                            |
| ---- | ------------------------------------- | ------------------------ | -------------------------------- |
| 1    | Setup: Svelte boilerplate, CI, config | Owner with a local agent | -                                |
| 2    | Coming soon page and CD               | Owner with a local agent | 1                                |
| 3a   | Rules and solver                      | Jonesy                   | 2                                |
| 3b   | Generator                             | Jonesy                   | 3a                               |
| -    | **Owner plays printed puzzles**       | Owner                    | 3b                               |
| 4    | Theme and small UI library            | Peely                    | 2, can run alongside 3           |
| 5a   | Playable board                        | Jonesy                   | 4 and the owner's approval of 3b |
| 5b   | Menu, difficulty, saving, timer       | Jonesy                   | 5a                               |
| 6    | Offline, installable, polish          | Either                   | 5b                               |

## Step 1: setup

- App with one page and all tooling. Copy config from `world-wide-bulb/web` and adapt it: `package.json` scripts, `vite.config.ts` (it holds the adapter config, there is no `svelte.config.js`), ESLint, Prettier, `pnpm-workspace.yaml` (keep `minimumReleaseAge`), `justfile`. Drop everything related to Go, Shiki and the API.
- Use the Playwright `projects` in GoStrategy's `code/frontend/playwright.config.ts` as the multi-browser example.
- `renovate.json` extending `github>dotactions/renovate-config`.
- `ci.yml`: lint, format and type check; unit tests with coverage; E2E against the production build. Calls the reusable `ci.yml` from `dotactions/node`.
- `security.yml`: Trivy, Semgrep (`p/default p/typescript`) and zizmor from `dotactions/security`. Findings are reported and don't fail the PR.
- Every job sets `timeout-minutes`, every checkout sets `persist-credentials: false`, every action is pinned to a release SHA.

Done when:

- One unit test and one E2E test run in CI, and a deliberately broken test turns the PR red.
- The owner has added the `Node / Lint`, `Node / Unit tests` and `Node / E2E` checks to the `main - PR` ruleset.

## Step 2: coming soon and CD

- Coming soon page: name, one line of text, works on a phone.
- Show that line through Paraglide, following Translations in `AGENTS.md`: `ssr = false` and `<html lang>` in the root layout.
- `Dockerfile` and `nginx.conf` based on GoStrategy's frontend, with the cache rules from `AGENTS.md` and a strict Content Security Policy. `docker-compose.yaml` and the deploy workflow based on world-wide-bulb.
- A merge to `main` deploys to staging, a `v*` tag puts that same image in production. The `staging` environment only accepts `main`, `production` only `v*` tags. Each has its own key, which can only ask its server to start one image of this project, by digest.
- Changes in `nix-config`, in a separate PR there: a deploy key per environment in `lib/keys.nix`, a `custom.server.deploys` entry on `salty-springs` and `retail-row`, two virtual hosts on `battle-bus`, and entries in the Homepage and Gatus config of `lobby`.
- Owner: point both domains to the Cloudflare Tunnel, set the GHCR package to public, fill in both environments, and only allow the owner to create `v*` tags.

Done when:

- A merge to `main` puts a visible change on `https://staging-dotminos.dotsem.be`, a `v*` tag puts it on `https://dotminos.dotsem.be`, and both open on the owner's phone.
- A container that doesn't start fails the deploy job.
- An E2E check against the container confirms the cache headers.
- E2E shows Dutch text and `<html lang="nl">` in a Dutch browser, and English in an English and a French one.

## Step 3a: rules and solver

- Types, board geometry, rule evaluation, seeded RNG, and a solver that counts solutions up to a limit and reports its steps.

Done when:

- Every rule is tested on its boundaries.
- The solver finds the same solutions as an independent brute-force version (test code only) on small boards, including boards with zero and multiple solutions.

## Step 3b: generator

- Generator, difficulty rating, puzzle ID encoding, and `just puzzle <id>`, which prints a puzzle as text.

How a puzzle is made:

1. Place random dominoes to form a connected board, which gives a known solution.
2. Split the board into regions. Region growth must look at the pips: with blind growth, `equal` regions almost never occur.
3. Derive a rule for each region from the pips in it.
4. Run the solver and reject the puzzle unless it has exactly one solution. Retry from the same RNG stream, within the step budget.

- Starting sizes: easy 4-5 dominoes, medium 6-8, hard 10-14. Tune them in this step.
- Difficulty is measured by how much the solver has to branch, not only by board size.

Done when:

- For a fixed range of seeds per difficulty, every puzzle is valid, has exactly one solution and stays within the step budget.
- The same ID gives the same puzzle, stored examples detect accidental output changes, and malformed IDs are rejected.
- **Owner:** solved at least five printed puzzles per difficulty and approved them. A nicer UI can't fix boring puzzles.

## Step 4: theme and UI library

- Start with two or three mockups for the owner to choose from, based on the owner's examples. Build only the chosen one.
- Tokens for colour, type, spacing and radius, in light and dark. Region colours stay distinguishable for colour-blind players and never look like NYT's.
- Components: button and dialog in `src/lib/components/ui/`, domino in `src/routes/play/`. Anything else is built in the step that needs it.

Done when:

- The coming soon page uses the theme, and the domino shows every value from 0 to 6 in all four rotations.
- E2E covers keyboard use and focus handling of the dialog.

## Step 5a: playable board

- Board, tray, drag, rotate, keyboard control, region feedback, win state. Generation runs in the page's Web Worker, with loading and error states.
- Pointer events, not HTML5 drag-and-drop. Drag to place, tap to rotate, drag off the board to return to the tray.
- Everything is also possible by keyboard. State is never shown by colour alone.
- A region is marked wrong only once all its cells are filled.
- There is no undo button: a domino can simply be moved back.

Done when:

- E2E solves a puzzle by dragging on every project and by keyboard on desktop.
- Invalid drops return to the tray, the page doesn't scroll while dragging, and the largest hard board fits a 375 px wide screen.
- **Owner:** played it on the real phone and computer.

## Step 5b: menu and saving

- Difficulty choice, new puzzle, shareable link, timer that can be hidden, resume after reload, solved count and best time per difficulty, reset. Stored data has a version and is validated when read.
- Language switch between English and Dutch. Each language is listed by its own name.

Done when:

- E2E reloads halfway through and continues, and opens a shared link to the same puzzle.
- Corrupt or unavailable storage gives a fresh game, not a crash.
- E2E switches language: the choice survives a reload, wins over the browser language, leaves the URL alone and keeps the running game.

## Step 6: refinement

Exactly these items. Anything new goes on a list for later.

- Web manifest, icons, and a service worker that caches the app. Check the SvelteKit 3 docs first: the service worker API differs from version 2, and many examples online are for the old one.
- Notice when a new version is ready.
- Animations for placing, rotating and winning, respecting `prefers-reduced-motion`.
- Up to ten points from the owner's own play sessions.

Done when:

- E2E loads once, goes offline, reloads and generates a new puzzle.
- **Owner:** installed it on the phone and played in airplane mode.

## Known risks

| Risk                                                 | Handled in                                                                                                   |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Unique hard puzzles are too rare or too slow to find | Step 3b. Make rules stricter, then shrink boards. If neither works, ask the owner before dropping uniqueness |
| Puzzles are correct but not fun                      | The owner's play test after step 3b                                                                          |
| Drag conflicts with scrolling on a phone             | Step 5a, WebKit and phone profiles plus the real phone                                                       |
| An update leaves a stale cached app                  | Cache rules in step 2, update notice in step 6                                                               |
