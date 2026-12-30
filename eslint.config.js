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
		files: ['src/lib/engine/**/*.ts', '**/*.test.ts', 'tests/**/*.ts'],
		linterOptions: { noInlineConfig: true }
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
			],
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							regex: '^(svelte|\\$app|\\$env|node:|#lib$|#lib/(?!engine/))',
							message: 'The engine only imports from the engine.'
						},
						{
							regex: '^(\\.\\./)+(state|worker|components|routes)(/|$)',
							message: 'The engine only imports from the engine.'
						}
					]
				}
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
		files: ['tests/**/*.ts'],
		rules: {
			...playwright.configs['flat/recommended'].rules,
			'playwright/expect-expect': 'error',
			'playwright/no-skipped-test': 'error',
			'playwright/no-wait-for-timeout': 'error'
		}
	},
	{
		files: ['tests/**/*.e2e.ts'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					name: '@playwright/test',
					importNames: ['test'],
					message: 'Import test from ./fixtures, it fails on browser errors.'
				}
			]
		}
	}
);
