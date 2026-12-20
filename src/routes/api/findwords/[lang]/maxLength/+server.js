import { error, json } from '@sveltejs/kit';
import { LANGS, getIndex } from '#lib/server/words.js';

export const GET = ({ params }) => {
	if (!(/** @type {readonly string[]} */ (LANGS).includes(params.lang)))
		error(400, 'Invalid language');
	return json({ maxWordLength: getIndex(params.lang).maxLength });
};
