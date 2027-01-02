import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';
import base from '../../../playwright.config';

const root = path.resolve(import.meta.dirname, '../../..');

export default defineConfig({
	...base,
	testDir: root,
	testMatch: '**/*.shot.ts',
	// why: shots of a specific state live in the ignored .screenshots folder
	respectGitIgnore: false,
	outputDir: path.join(root, 'test-results/screenshots'),
	reporter: 'list',
	// why: WebKit screenshots inject a stylesheet, which the Content Security Policy blocks
	use: { ...base.use, bypassCSP: true },
	projects: [
		{ name: 'desktop', use: { ...devices['Desktop Chrome'] } },
		{ name: 'phone', use: { ...devices['iPhone 15'] } }
	]
});
