import { paraglideVitePlugin } from '@inlang/paraglide-js';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		tailwindcss(),
		paraglideVitePlugin({ project: './project.inlang' }),
		sveltekit({
			preprocess: vitePreprocess(),
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({
				pages: 'build',
				assets: 'build',
				fallback: '404.html',
				precompress: false,
				strict: true
			})
		})
	],
	test: {
		include: ['src/**/*.test.ts', '*.test.ts'],
		expect: { requireAssertions: true },
		coverage: {
			provider: 'v8',
			reporter: ['text', 'lcov'],
			include: ['src/lib/**/*.ts', 'src/routes/**/*.ts'],
			// why: a worker entry only runs inside a Worker, which Node doesn't have
			exclude: ['**/*.test.ts', '**/*.d.ts', 'src/routes/**/*.worker.ts'],
			thresholds: { 'src/lib/engine/**/*.ts': { lines: 90, branches: 90 } }
		}
	}
});
