import { defineConfig } from '@inlang/paraglide-js';

// why: the type check compiles through the CLI and everything else through Vite. Both read
// this file, and the pinned options make them write the same files, so they can run side by side.
export default defineConfig({
	outdir: './src/lib/paraglide',
	strategy: ['localStorage', 'preferredLanguage', 'baseLocale'],
	emitTsDeclarations: true,
	outputStructure: 'message-modules',
	isServer: 'import.meta.env.SSR',
	isDevelopment: 'import.meta.env.DEV'
});
