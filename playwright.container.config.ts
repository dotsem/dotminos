import { defineConfig } from '@playwright/test';
import process from 'node:process';
import base from './playwright.config';

const port = Number(process.env.PORT ?? 2000);

/** Runs every E2E test, plus the ones that need nginx, against a container that is already up. */
export default defineConfig({
	...base,
	testMatch: ['**/*.e2e.ts', '**/*.container.ts'],
	webServer: undefined,
	use: { ...base.use, baseURL: `http://localhost:${port}` }
});
