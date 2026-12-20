// src/hooks.js
import { deLocalizeUrl } from '#lib/paraglide/runtime.js';

/** @type {import('@sveltejs/kit').Reroute} */
export const reroute = (event) => deLocalizeUrl(event.url).pathname;
