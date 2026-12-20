import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WordIndex, normalizeLetters } from './words.js';

const index = new WordIndex([
	'seat',
	'east',
	'teas',
	'tease',
	'eats',
	'set',
	'a',
	'Haus',
	'quiz',
	'sat ',
	'',
	'seat'
]);

test('normalizeLetters transliterates and strips', () => {
	assert.equal(normalizeLetters('H, ä ö-ü ß 1'), 'haeoeuess');
});

test('word list is deduplicated, lower-cased input only, sorted by length', () => {
	// 'Haus' is not lower-case a-z (the loader lower-cases before building the index)
	assert.deepEqual(index.words, ['a', 'set', 'east', 'eats', 'quiz', 'seat', 'teas', 'tease']);
	assert.equal(index.maxLength, 5);
});

test('contains: every letter at least as often as given', () => {
	assert.deepEqual(index.find('ets').words, ['set', 'east', 'eats', 'seat', 'teas', 'tease']);
	assert.deepEqual(index.find('ee').words, ['tease']);
	assert.deepEqual(index.find('ets', { min: 5 }).words, ['tease']);
	assert.deepEqual(index.find('ets', { max: 3 }).words, ['set']);
});

test('exact: anagrams only', () => {
	assert.deepEqual(index.find('ates', { exact: true }).words, ['east', 'eats', 'seat', 'teas']);
	assert.deepEqual(index.find('ate', { exact: true }).words, []);
});

test('limit caps the words but not the total', () => {
	const r = index.find('e', { limit: 2 });
	assert.equal(r.total, 6);
	assert.deepEqual(r.words, ['set', 'east']);
});
