// hook.server.js
import { building } from '$app/environment';
import { loadWordLists } from '#lib/server/words.js';
import { paraglideMiddleware } from '#lib/paraglide/server.js';
import { getTextDirection } from '#lib/paraglide/runtime.js';

/** @type {import('@sveltejs/kit').Handle} */
export const handle = ({ event, resolve }) =>
	paraglideMiddleware(event.request, ({ request, locale }) =>
		resolve(
			{ ...event, request },
			{
				transformPageChunk: ({ html }) =>
					html.replace('%lang%', locale).replace('%dir%', getTextDirection(locale))
			}
		)
	);

/** @type {import('@sveltejs/kit').ServerInit} */
export const init = async () => {
	// Prerendering the page needs no word lists.
	if (!building) await loadWordLists();
};
