import { test as base, expect } from '@playwright/test';

/** Fails any test whose page logs an error, throws, or gets a failed response. */
export const test = base.extend<{ browserErrors: string[] }>({
	browserErrors: [
		async ({ page }, use) => {
			const errors: string[] = [];
			page.on('pageerror', (error) => errors.push(`uncaught: ${error.message}`));
			page.on('console', (message) => {
				if (message.type() === 'error') errors.push(`console: ${message.text()}`);
			});
			page.on('response', (response) => {
				if (response.status() >= 400) errors.push(`${response.status()}: ${response.url()}`);
			});

			await use(errors);

			expect(errors, 'browser errors during the test').toEqual([]);
		},
		{ auto: true }
	]
});

export { expect };
