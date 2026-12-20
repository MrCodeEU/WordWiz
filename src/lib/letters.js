/**
 * Lower-case the input, transliterate umlauts and ß (the German word list is
 * transliterated too), and keep only a-z. Shared by the page and the API.
 * @param {string} input
 * @returns {string}
 */
export function normalizeLetters(input) {
	return input
		.toLowerCase()
		.replaceAll('ä', 'ae')
		.replaceAll('ö', 'oe')
		.replaceAll('ü', 'ue')
		.replaceAll('ß', 'ss')
		.replace(/[^a-z]/g, '');
}
