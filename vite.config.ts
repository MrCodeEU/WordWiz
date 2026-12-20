import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			// adapter-node output also runs on Bun (see Dockerfile).
			adapter: adapter(),
			// The page is prerendered; the German variant has no link the crawler
			// could follow (the language toggle navigates in script), so list it.
			prerender: { entries: ['*', '/de'] }
		}),
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			strategy: ['url', 'cookie', 'baseLocale']
		})
	],
	// Bundle every dependency into the server build, so the production image
	// needs no node_modules at all (see Dockerfile). Set on the environment:
	// SvelteKit 3 passes its own ssr.noExternal list, which replaces a
	// top-level `ssr.noExternal: true`.
	environments: {
		ssr: {
			resolve: {
				noExternal: true
			}
		}
	}
});
