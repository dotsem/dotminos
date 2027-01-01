import { expect, test } from './fixtures';

const cases = [
	{ browser: 'nl-BE', lang: 'nl', text: /^Binnenkort/ },
	{ browser: 'en-GB', lang: 'en', text: /^Coming soon/ },
	{ browser: 'fr-BE', lang: 'en', text: /^Coming soon/ }
];

for (const { browser, lang, text } of cases) {
	test.describe(`a ${browser} browser`, () => {
		test.use({ locale: browser });

		test(`shows ${lang}`, async ({ page }) => {
			await page.goto('/');

			await expect(page.getByRole('paragraph')).toHaveText(text);
			await expect(page.locator('html')).toHaveAttribute('lang', lang);
		});
	});
}
