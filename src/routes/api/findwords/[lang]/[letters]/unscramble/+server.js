import { search } from '#lib/server/search.js';

/** Words made of exactly the given letters (anagrams). */
export const GET = (event) => search(event, true);
