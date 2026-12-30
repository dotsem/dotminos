import { ESLint } from 'eslint';
import { describe, expect, test } from 'vitest';

// why: a wrong glob or a dropped rule switches a guard off without any error
const eslint = new ESLint({ cwd: import.meta.dirname });

async function rulesBrokenBy(code: string, filePath: string): Promise<(string | null)[]> {
	const [result] = await eslint.lintText(code, { filePath });
	return result.messages.map((message) => message.ruleId);
}

describe('engine purity', () => {
	const engineFile = 'src/lib/engine/solver.ts';

	test.each([
		['Math.random', 'export const n = Math.random();', 'no-restricted-properties'],
		['Date', 'export const now = Date.now();', 'no-restricted-globals'],
		['timers', 'setTimeout(() => {}, 1);', 'no-restricted-globals'],
		['performance', 'export const t = performance.now();', 'no-restricted-globals'],
		['the DOM', "document.title = 'x';", 'no-restricted-globals'],
		['globalThis', 'export const g = globalThis;', 'no-restricted-globals'],
		['Svelte', "export { tick } from 'svelte';", 'no-restricted-imports'],
		['SvelteKit modules', "export { page } from '$app/state';", 'no-restricted-imports'],
		['the UI layer', "export * from '#lib/state/game';", 'no-restricted-imports'],
		['a relative path out', "export * from '../state/game';", 'no-restricted-imports']
	])('rejects %s', async (_name, code, rule) => {
		expect(await rulesBrokenBy(code, engineFile)).toContain(rule);
	});

	test('allows pure code and imports within the engine', async () => {
		const code = [
			"import { next } from './rng';",
			"import type { Board } from '#lib/engine/types';",
			'export const roll = (board: Board) => Math.floor(next(board) * 7);'
		].join('\n');
		expect(await rulesBrokenBy(code, engineFile)).toEqual([]);
	});

	test('leaves code outside the engine alone', async () => {
		const code = 'export const now = () => Date.now();';
		expect(await rulesBrokenBy(code, 'src/lib/state/timer.ts')).toEqual([]);
	});
});

describe('test discipline', () => {
	const vitest = (body: string) => `import { expect, test } from 'vitest';\n${body}`;
	const playwright = (body: string) => `import { expect, test } from './fixtures';\n${body}`;

	test.each(['skip', 'only', 'todo', 'skipIf', 'runIf', 'fails'])(
		'rejects test.%s in unit tests',
		async (modifier) => {
			const code = vitest(`test.${modifier}('x', () => { expect(1).toBe(1); });`);
			expect(await rulesBrokenBy(code, 'src/lib/engine/solver.test.ts')).toContain(
				'no-restricted-syntax'
			);
		}
	);

	test.each([
		['skipped tests', "test.skip('x', async () => {});", 'playwright/no-skipped-test'],
		['focused tests', "test.only('x', async () => {});", 'playwright/no-focused-test'],
		[
			'fixed waits',
			"test('x', async ({ page }) => { await page.waitForTimeout(5); });",
			'playwright/no-wait-for-timeout'
		],
		[
			'a missing await',
			"test('x', async ({ page }) => { expect(page.locator('a')).toBeVisible(); });",
			'playwright/missing-playwright-await'
		],
		['tests without assertions', "test('x', async () => {});", 'playwright/expect-expect']
	])('rejects %s in e2e tests', async (_name, body, rule) => {
		expect(await rulesBrokenBy(playwright(body), 'tests/page.e2e.ts')).toContain(rule);
	});

	test('rejects e2e tests that bypass the shared fixtures', async () => {
		const code = "import { test } from '@playwright/test';\nexport { test };";
		expect(await rulesBrokenBy(code, 'tests/page.e2e.ts')).toContain('no-restricted-imports');
	});
});

test.each(['src/lib/engine/solver.ts', 'src/lib/engine/solver.test.ts', 'tests/page.e2e.ts'])(
	'ignores disable comments in %s',
	async (file) => {
		const code = '/* eslint-disable */\nexport const value: any = 1;';
		expect(await rulesBrokenBy(code, file)).toContain('@typescript-eslint/no-explicit-any');
	}
);

test('rejects files over 300 lines', async () => {
	const lines = (count: number) => '// line\n'.repeat(count - 1) + '// line';
	expect(await rulesBrokenBy(lines(301), 'src/lib/big.ts')).toContain('max-lines');
	expect(await rulesBrokenBy(lines(300), 'src/lib/big.ts')).toEqual([]);
});
