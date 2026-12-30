import { defineConfig, devices } from '@playwright/test';
import process from 'node:process';

// why: agents on the same machine need their own port to run side by side
const port = Number(process.env.E2E_PORT ?? 4173);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
	testDir: 'tests',
	testMatch: '**/*.e2e.ts',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: 0,
	reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
	webServer: {
		command: `pnpm run build && pnpm run preview --port ${port} --strictPort`,
		cwd: import.meta.dirname,
		url: baseURL,
		// why: a server left running would serve another checkout or an old build
		reuseExistingServer: false
	},
	use: {
		baseURL,
		contextOptions: { reducedMotion: 'reduce' },
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure'
	},
	projects: [
		{ name: 'chromium', use: { ...devices['Desktop Chrome'] } },
		{ name: 'webkit', use: { ...devices['Desktop Safari'] } },
		{ name: 'android', use: { ...devices['Pixel 7'] } },
		{ name: 'iphone', use: { ...devices['iPhone 15'] } }
	]
});
