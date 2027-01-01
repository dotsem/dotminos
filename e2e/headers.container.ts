import { expect, test } from './fixtures';

test('hashed files are cached for a year', async ({ page, request }) => {
	await page.goto('/');
	const script = await page.locator('link[rel="modulepreload"]').first().getAttribute('href');

	const response = await request.get(new URL(script!, page.url()).href);

	expect(response.status()).toBe(200);
	expect(new URL(response.url()).pathname).toMatch(/^\/_app\/immutable\//);
	expect(response.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
});

for (const path of ['/', '/index.html', '/_app/version.json', '/favicon.svg']) {
	test(`${path} is always revalidated`, async ({ request }) => {
		const response = await request.get(path);

		expect(response.status()).toBe(200);
		expect(response.headers()['cache-control']).toBe('no-cache');
	});
}

for (const path of ['/missing', '/_app/immutable/missing.js']) {
	test(`${path} is a 404 that is not cached`, async ({ request }) => {
		const response = await request.get(path);

		expect(response.status()).toBe(404);
		expect(response.headers()['cache-control']).toBe('no-cache');
	});
}

test('security headers are sent, also on a 404', async ({ request }) => {
	for (const path of ['/', '/missing']) {
		const headers = (await request.get(path)).headers();

		expect(headers['content-security-policy']).toBe("frame-ancestors 'none'");
		expect(headers['x-content-type-options']).toBe('nosniff');
		expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
		expect(headers['server']).toBe('nginx');
	}
});
