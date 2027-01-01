import { ESLint } from 'eslint';
import { describe, expect, test } from 'vitest';

// why: a wrong glob or a dropped rule switches a guard off without any error
const eslint = new ESLint({
	cwd: import.meta.dirname,
	// why: type information needs files on disk, these tests lint made-up ones
	overrideConfig: {
		files: ['**/*.svelte', '**/*.svelte.ts'],
		languageOptions: { parserOptions: { projectService: false } }
	}
});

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

describe('folder boundaries', () => {
	const importingIn = (file: string, source: string) =>
		file.endsWith('.svelte')
			? `<script lang="ts">\n\timport '${source}';\n</script>`
			: `export * from '${source}';`;

	const button = 'src/lib/components/ui/button.svelte';
	const board = 'src/routes/play/board.svelte';
	const game = 'src/routes/play/game.svelte.ts';
	const home = 'src/routes/+page.svelte';

	test.each([
		['a UI element', button, '#lib/engine/types.ts'],
		['a UI element', button, '#lib/state/settings.svelte.ts'],
		['a UI element', button, '../../state/settings.svelte'],
		['a UI element', button, '../../../routes/play/board.svelte'],
		['a UI helper', 'src/lib/components/ui/focus.ts', '../../engine/rules'],
		['a page', board, '../stats/chart.svelte'],
		['a page', board, './../stats/chart.svelte'],
		['a page', board, '../../routes/stats/chart.svelte'],
		['a page', board, '#lib/../routes/stats/chart.svelte'],
		['page state', game, '../stats/totals.svelte'],
		['a page test', 'src/routes/play/game.svelte.test.ts', '../stats/totals.svelte'],
		['a nested page', 'src/routes/play/[id]/+page.svelte', '../../stats/chart.svelte'],
		['the home page', home, './play/board.svelte'],
		['page state', game, '#lib/engine/generator/regions.ts'],
		['the home page', home, '#lib/engine/generator/regions.ts'],
		['shared state', 'src/lib/state/stats.svelte.ts', '../engine/generator/regions'],
		['the engine', 'src/lib/engine/solver.ts', './generator/regions'],
		['an engine test', 'src/lib/engine/solver.test.ts', './generator/regions'],
		['an e2e test', 'e2e/play.e2e.ts', '../src/lib/engine/generator/regions'],
		['an e2e helper', 'e2e/solve.ts', '../src/lib/engine/generator/regions'],
		['the generator', 'src/lib/engine/generator/index.ts', '../../state/stats.svelte'],
		['the engine', 'src/lib/engine/solver.ts', '../../routes/play/generator.worker']
	])('rejects %s (%s) importing %s', async (_name, file, source) => {
		expect(await rulesBrokenBy(importingIn(file, source), file)).toContain('no-restricted-imports');
	});

	test.each([
		['a neighbour', button, './icon.svelte'],
		['SvelteKit state', button, '$app/state'],
		['a neighbour', board, './domino.svelte'],
		['its worker', game, './generator.worker?worker'],
		['generated types', 'src/routes/play/+page.ts', './$types'],
		['a parent file', board, '../layout.css'],
		['a parent file', 'src/routes/play/[id]/+page.svelte', '../board.svelte'],
		['a UI element', board, '#lib/components/ui/button.svelte'],
		['a UI element', board, '../../lib/components/ui/button.svelte'],
		['the engine', game, '#lib/engine/rules.ts'],
		['the generator', 'src/routes/play/generator.worker.ts', '#lib/engine/generator/index.ts'],
		['the generator', 'src/lib/engine/solver.test.ts', './generator'],
		['the generator', 'e2e/play.e2e.ts', '../src/lib/engine/generator/index'],
		['its own stylesheet', 'src/routes/+layout.svelte', './layout.css'],
		['a generator file', 'src/lib/engine/generator/index.ts', './regions'],
		[
			'a generator file',
			'src/lib/engine/generator/regions.test.ts',
			'#lib/engine/generator/rng.ts'
		],
		['engine types', 'src/lib/engine/generator/regions.ts', '../types']
	])('allows %s in %s: %s', async (_name, file, source) => {
		expect(await rulesBrokenBy(importingIn(file, source), file)).toEqual([]);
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
		expect(await rulesBrokenBy(playwright(body), 'e2e/page.e2e.ts')).toContain(rule);
	});

	test('rejects e2e tests that bypass the shared fixtures', async () => {
		const code = "import { test } from '@playwright/test';\nexport { test };";
		expect(await rulesBrokenBy(code, 'e2e/page.e2e.ts')).toContain('no-restricted-imports');
	});
});

test.each(['src/lib/engine/solver.ts', 'src/lib/engine/solver.test.ts', 'e2e/page.e2e.ts'])(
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
