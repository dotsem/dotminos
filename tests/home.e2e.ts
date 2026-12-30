import { expect, test } from './fixtures';

test('home page shows the app and fits the screen', async ({ page }) => {
	await page.goto('/');

	await expect(page).toHaveTitle('dotminos');
	await expect(page.getByRole('heading', { level: 1, name: 'dotminos' })).toBeVisible();

	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow).toBe(0);
});
