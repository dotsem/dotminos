import prettier from 'eslint-config-prettier';
import path from 'node:path';
import js from '@eslint/js';
import playwright from 'eslint-plugin-playwright';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');

const impureGlobals = [...Object.keys(globals.browser), 'Date', 'globalThis', 'process'].filter(
	(name) => name !== 'structuredClone'
);

const engineOnly = {
	regex:
		'^(svelte|\\$app|\\$env|node:|#lib$|#lib/(?!engine/))|^(\\.\\./)+(state|components|routes)(/|$)',
	message: 'The engine only imports from the engine.'
};
const generatorIndexOnly = {
	regex: '^[#.].*/generator/(?!index(\\.[jt]s)?$)',
	message: 'Import the generator through its index.'
};
const noGameInUi = {
	regex: '^(#lib/|(\\./)?\\.\\./)(.*/)?(engine|state|routes)(/|$)',
	message: 'General UI elements know nothing about the game: pass this in as a prop.'
};
const noOtherPage = {
	// a path that climbs out of a folder and down into another one, unless that is src/lib
	regex: '^(\\./)?(\\.\\./)+(?!\\.\\./|lib/)[^/]+/|/routes/',
	message: "Pages don't import from each other: move shared code to src/lib."
};
const noPageFromRoot = {
	regex: '^\\./[^/]+/',
	message: noOtherPage.message
};

// why: a later block replaces this rule instead of adding to it, so every block lists all its patterns
const restrictImports = (patterns, paths = []) => ({
	'no-restricted-imports': ['error', { paths, patterns }]
});

export default defineConfig(
	includeIgnoreFile(gitignorePath),
	js.configs.recommended,
	ts.configs.recommended,
	svelte.configs.recommended,
	prettier,
	svelte.configs.prettier,
	{
		languageOptions: { globals: { ...globals.browser, ...globals.node } },
		rules: {
			// typescript-eslint strongly recommend that you do not use the no-undef lint rule on TypeScript projects.
			// see: https://typescript-eslint.io/troubleshooting/faqs/eslint/#i-get-errors-from-the-no-undef-rule-about-global-variables-not-being-defined-even-though-there-are-no-typescript-errors
			'no-undef': 'off'
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: {
			parserOptions: {
				projectService: true,
				extraFileExtensions: ['.svelte'],
				parser: ts.parser
			}
		}
	},
	{
		rules: { 'max-lines': ['error', 300] }
	},
	{
		files: ['src/lib/engine/**/*.ts', '**/*.test.ts', 'e2e/**/*.ts'],
		linterOptions: { noInlineConfig: true }
	},
	{
		ignores: ['src/lib/engine/generator/**'],
		rules: restrictImports([generatorIndexOnly])
	},
	{
		files: ['src/lib/components/ui/**'],
		rules: restrictImports([noGameInUi])
	},
	{
		files: ['src/routes/**'],
		rules: restrictImports([generatorIndexOnly, noOtherPage])
	},
	{
		files: ['src/routes/*'],
		rules: restrictImports([generatorIndexOnly, noOtherPage, noPageFromRoot])
	},
	{
		files: ['src/lib/engine/**/*.ts'],
		ignores: ['**/*.test.ts', 'src/lib/engine/generator/**'],
		rules: restrictImports([engineOnly, generatorIndexOnly])
	},
	{
		files: ['src/lib/engine/generator/**/*.ts'],
		ignores: ['**/*.test.ts'],
		rules: restrictImports([engineOnly])
	},
	{
		files: ['src/lib/engine/**/*.ts'],
		ignores: ['**/*.test.ts'],
		rules: {
			'no-restricted-globals': [
				'error',
				...impureGlobals.map((name) => ({
					name,
					message: 'The engine is pure: pass this in as an argument.'
				}))
			],
			'no-restricted-properties': [
				'error',
				{ object: 'Math', property: 'random', message: 'Use the seeded RNG argument.' }
			]
		}
	},
	{
		files: ['**/*.test.ts'],
		rules: {
			'no-restricted-syntax': [
				'error',
				{
					selector:
						'MemberExpression[object.name=/^(test|it|describe)$/][property.name=/^(skip|only|todo|skipIf|runIf|fails)$/]',
					message: 'Every test runs. If a test is wrong, stop and report why.'
				}
			]
		}
	},
	{
		...playwright.configs['flat/recommended'],
		files: ['e2e/**/*.ts'],
		rules: {
			...playwright.configs['flat/recommended'].rules,
			'playwright/expect-expect': 'error',
			'playwright/no-skipped-test': 'error',
			'playwright/no-wait-for-timeout': 'error'
		}
	},
	{
		files: ['e2e/**/*.{e2e,container}.ts'],
		rules: restrictImports(
			[generatorIndexOnly],
			[
				{
					name: '@playwright/test',
					importNames: ['test'],
					message: 'Import test from ./fixtures, it fails on browser errors.'
				}
			]
		)
	}
);
