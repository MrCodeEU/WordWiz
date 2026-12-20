import { error, json } from '@sveltejs/kit';
import { LANGS, MAX_LIMIT, getIndex, normalizeLetters } from './words.js';

/** Longest letter input a search accepts. */
const MAX_LETTERS = 40;

/**
 * @param {string | null} value
 * @param {number} fallback
 */
function intParam(value, fallback) {
	const n = Number.parseInt(value ?? '', 10);
	return Number.isFinite(n) ? n : fallback;
}

/**
 * Shared handler for the search endpoints.
 * Query parameters: min, max (word length, contains mode only), limit.
 * @param {{ params: Record<string, string>, url: URL }} event
 * @param {boolean} exact
 */
export function search({ params, url }, exact) {
	const { lang } = params;
	if (!(/** @type {readonly string[]} */ (LANGS).includes(lang))) error(400, 'Invalid language');

	const letters = normalizeLetters(params.letters ?? '');
	if (!letters) error(400, 'No letters given');
	if (letters.length > MAX_LETTERS) error(400, `At most ${MAX_LETTERS} letters`);

	const limit = Math.min(
		Math.max(intParam(url.searchParams.get('limit'), MAX_LIMIT), 1),
		MAX_LIMIT
	);
	const result = getIndex(lang).find(letters, {
		exact,
		min: intParam(url.searchParams.get('min'), 1),
		max: intParam(url.searchParams.get('max'), Infinity),
		limit
	});
	return json({ letters, ...result, truncated: result.total > result.words.length });
}
