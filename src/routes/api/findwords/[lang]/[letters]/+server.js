import { search } from '#lib/server/search.js';

/** Words that contain all given letters. */
export const GET = (event) => search(event, false);
