import type { Page } from '@playwright/test';
import path from 'node:path';
import { test } from '../../../tests/fixtures';

const outputDir = path.resolve(import.meta.dirname, '../../../.screenshots');

/** Saves the full page as `.screenshots/<name>-<desktop|phone>.png` and prints the path. */
export async function capture(page: Page, name: string): Promise<void> {
	const file = path.join(outputDir, `${name}-${test.info().project.name}.png`);
	await page.evaluate(() => document.fonts.ready);
	await page.screenshot({ path: file, fullPage: true });
	console.log(file);
}

export { test };
