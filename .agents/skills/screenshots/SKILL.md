---
name: screenshots
description: Take desktop and phone screenshots of the app with Playwright, then add them to a pull request or show them in chat. Use before opening or updating any PR that changes something visible, and whenever someone asks to see, show or screenshot the app, a page or a state.
---

# Screenshots

Every image comes from the production build, in desktop Chromium and on an iPhone profile.

## 1. Take them

Pages:

```sh
just screenshot            # home page
just screenshot / /play    # several pages
```

A state that needs interaction (open dialog, half-solved puzzle, win): write a throwaway shot in `.screenshots/`, which git ignores. Use fixed puzzle IDs, so before and after show the same puzzle.

```ts
// .screenshots/menu.shot.ts
import { capture, test } from '../.agents/skills/screenshots/capture';

test('menu', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: 'Menu' }).click();
	await capture(page, 'menu-open');
});
```

```sh
just screenshot-state .screenshots/menu.shot.ts
```

Images land in `.screenshots/<name>-desktop.png` and `.screenshots/<name>-phone.png`. The run fails if the page logs an error or a request fails. The image is still saved, but fix the error first.

For a before/after pair, take the old one on `main` and move it to `.screenshots/before/`.

## 2. Look at them

Open every image and check it before sharing: text cut off, overlap, wrong contrast, content outside the phone screen, a state that isn't the one you meant. Fix what is wrong and take it again. Describe what the image shows, not what the code should do.

## 3. Share them

In a PR, reference the files in the Screenshots section of the body and attach them. `gh` uploads each file and rewrites the link. Paths are relative to the body file, so write the body to `.screenshots/pr.md`:

```md
| Desktop                     | Phone                     |
| --------------------------- | ------------------------- |
| ![Home](./home-desktop.png) | ![Home](./home-phone.png) |
```

```sh
gh pr create --title "..." --body-file .screenshots/pr.md \
  --attach .screenshots/home-desktop.png --attach .screenshots/home-phone.png
```

- Existing PR: `gh pr edit <number>` takes the same `--body-file` and `--attach`. Replace outdated images when the UI changes again.
- `--attach` needs gh 2.105 or newer; the nix shell has it.
- If the upload fails, say so in the PR and share the images in chat. Never commit screenshots.

In chat, embed them with their absolute path: `![Home on a phone](/absolute/path/.screenshots/home-phone.png)`.
