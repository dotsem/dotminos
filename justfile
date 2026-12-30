shots := 'pnpm exec playwright test -c .agents/skills/screenshots/playwright.config.ts'

# List available recipes
default:
    @just --list

# Install dependencies and git hooks
install:
    pnpm install
    lefthook install

# Run the development server
dev:
    pnpm dev

# Build the static site
build:
    pnpm build

# Format all code
fmt:
    pnpm format

# Check formatting
fmt-check:
    pnpm format:check

# Lint all code
lint:
    pnpm lint

# Lint and apply automatic fixes
lint-fix:
    pnpm lint --fix

# Run type checks
check:
    pnpm check

# Run unit tests, e.g. just test src/lib/engine
test *args:
    pnpm test:unit {{ args }}

# Run unit tests with coverage and the engine threshold
coverage:
    pnpm test:coverage

# Run end-to-end tests against the production build, e.g. just e2e --project=iphone
e2e *args:
    pnpm test:e2e {{ args }}

# Screenshot pages into .screenshots, e.g. just screenshot / /play
screenshot *paths='/':
    SCREENSHOT_PATHS='{{ paths }}' {{ shots }} pages.shot

# Run a throwaway shot of a specific state, e.g. just screenshot-state .screenshots/menu.shot.ts
screenshot-state file:
    {{ shots }} {{ file }}

# Run everything CI requires, in the same order
verify: lint fmt-check check coverage e2e

# Install Playwright browsers outside the nix shell
playwright-install *browsers='chromium webkit':
    pnpm exec playwright install --with-deps {{ browsers }}

# Audit dependencies
audit:
    pnpm audit --audit-level high
