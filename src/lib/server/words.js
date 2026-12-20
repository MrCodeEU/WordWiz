// Word lists and the search over them.
//
// Each language keeps its words sorted by length (then alphabetically) and,
// per word, 26 letter counts in one flat Uint8Array. A search only scans the
// words in the requested length range and compares counts. This needs about
// 30 MB for both lists; the old version kept a Map per word plus unused
// indexes and used well over 1 GB.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { normalizeLetters } from '../letters.js';

export const LANGS = /** @type {const} */ (['en', 'de']);
const FILES = { en: 'english.txt', de: 'german.txt' };
const A = 26;
const CODE_A = 'a'.charCodeAt(0);

/** Upper limit for the number of words one search returns. */
export const MAX_LIMIT = 2000;

class WordIndex {
	/** @param {string[]} words */
	constructor(words) {
		const unique = [...new Set(words)].filter((w) => /^[a-z]+$/.test(w));
		unique.sort((a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0));
		this.words = unique;
		this.counts = new Uint8Array(unique.length * A);
		/** @type {Map<number, [number, number]>} word length -> [start, end) */
		this.ranges = new Map();
		for (let i = 0; i < unique.length; i++) {
			const w = unique[i];
			const base = i * A;
			for (let j = 0; j < w.length; j++) this.counts[base + w.charCodeAt(j) - CODE_A]++;
			const r = this.ranges.get(w.length);
			if (r) r[1] = i + 1;
			else this.ranges.set(w.length, [i, i + 1]);
		}
		this.maxLength = unique.length ? unique[unique.length - 1].length : 0;
	}

	/**
	 * Words that contain all given letters (each as often as given), or with
	 * `exact`, words made of exactly these letters (anagrams).
	 * @param {string} letters normalized a-z letters
	 * @param {{ exact?: boolean, min?: number, max?: number, limit?: number }} [opts]
	 * @returns {{ total: number, words: string[] }}
	 */
	find(letters, { exact = false, min = 1, max = Infinity, limit = MAX_LIMIT } = {}) {
		const need = new Uint8Array(A);
		for (let j = 0; j < letters.length; j++) need[letters.charCodeAt(j) - CODE_A]++;
		/** @type {number[]} letter indexes that are required */
		const required = [];
		for (let k = 0; k < A; k++) if (need[k]) required.push(k);

		const lo = exact ? letters.length : Math.max(min, letters.length, 1);
		const hi = exact ? letters.length : Math.min(max, this.maxLength);
		const words = [];
		let total = 0;
		for (let len = lo; len <= hi; len++) {
			const range = this.ranges.get(len);
			if (!range) continue;
			for (let i = range[0]; i < range[1]; i++) {
				const base = i * A;
				let ok = true;
				for (const k of required) {
					// exact: same length + every given letter as often as given
					// means no other letters are left over
					if (exact ? this.counts[base + k] !== need[k] : this.counts[base + k] < need[k]) {
						ok = false;
						break;
					}
				}
				if (!ok) continue;
				total++;
				if (words.length < limit) words.push(this.words[i]);
			}
		}
		return { total, words };
	}
}

/** @type {Map<string, WordIndex>} */
const indexes = new Map();

/**
 * Load both word lists. WORDS_DIR overrides the directory (default
 * ./data/words relative to the working directory).
 */
export async function loadWordLists() {
	const dir = process.env.WORDS_DIR ?? join(process.cwd(), 'data', 'words');
	for (const lang of LANGS) {
		const started = performance.now();
		const text = await readFile(join(dir, FILES[lang]), 'utf-8');
		const index = new WordIndex(text.split('\n').map((w) => w.trim().toLowerCase()));
		indexes.set(lang, index);
		console.log(
			`Loaded ${index.words.length} ${lang} words in ${Math.round(performance.now() - started)} ms`
		);
	}
}

/**
 * @param {string} lang
 * @returns {WordIndex}
 */
export function getIndex(lang) {
	const index = indexes.get(lang);
	if (!index) throw new Error(`word list for ${lang} not loaded`);
	return index;
}

export { WordIndex, normalizeLetters };
