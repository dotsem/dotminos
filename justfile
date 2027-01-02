set minimum-version := '1.56.0'

shots := 'pnpm exec playwright test -c .agents/skills/screenshots/playwright.config.ts'

[default]
[private]
list:
    @just --list

# Install dependencies and git hooks
[group('setup')]
install:
    pnpm install
    lefthook install

# Audit dependencies
[group('setup')]
audit:
    pnpm audit --audit-level high

# Run the development server
[group('dev')]
dev:
    pnpm dev

# Build the static site
[group('dev')]
build:
    pnpm build

# Screenshot pages into .screenshots, e.g. just screenshot / /play
[group('dev')]
screenshot *paths='/':
    SCREENSHOT_PATHS='{{ paths }}' {{ shots }} pages.shot

# Run a throwaway shot of a specific state, e.g. just screenshot-state .screenshots/menu.shot.ts
[group('dev')]
screenshot-state file:
    {{ shots }} {{ file }}

# Format all code
[group('quality')]
fmt:
    pnpm format

# Check formatting
[group('quality')]
fmt-check:
    pnpm format:check

# Lint all code
[group('quality')]
lint:
    pnpm lint

# Lint and apply automatic fixes
[group('quality')]
lint-fix:
    pnpm lint --fix

# Run type checks
[group('quality')]
check:
    pnpm check

# Lint, check formatting and check types; one failure doesn't hide the others
[group('quality')]
[parallel]
static: lint fmt-check check

# Run everything CI requires
[group('quality')]
verify: static coverage e2e

# Run unit tests, e.g. just test -t "rejects Date"
[group('test')]
[positional-arguments]
test *args:
    pnpm test:unit "$@"

# Run unit tests with coverage and the engine threshold
[group('test')]
coverage:
    pnpm test:coverage

# Run end-to-end tests against the production build, e.g. just e2e --project=iphone
[group('test')]
[positional-arguments]
e2e *args:
    pnpm test:e2e "$@"

# Build the image, start it on port 2000 and run all end-to-end tests against it (needs Docker)
[group('test')]
e2e-container: build
    docker build -t ghcr.io/dotsem/dotminos:local .
    IMAGE=ghcr.io/dotsem/dotminos:local docker compose up -d --wait --wait-timeout 60
    pnpm test:container
