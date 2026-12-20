# WordWiz

Find English or German words from a set of letters.

- **Contains letters:** words that contain all given letters, each at least as often as given, optionally limited to a length range.
- **Unscramble:** words made of exactly the given letters (anagrams).

SvelteKit 3 + Svelte 5, Tailwind CSS 4, Paraglide JS for the English/German UI (`/` and `/de`).

## Word lists

`data/words/english.txt` and `data/words/german.txt`, one word per line, a-z only (the German list is transliterated: ä → ae, ß → ss; the input is transliterated the same way). The server loads them at startup from `WORDS_DIR` (default `./data/words`).

## API

- `GET /api/findwords/{en|de}/{letters}?min=&max=&limit=`: contains search
- `GET /api/findwords/{en|de}/{letters}/unscramble?limit=`: anagrams
- `GET /api/findwords/{en|de}/maxLength`

Letters may be separated by commas or not. The response is `{ letters, total, words, truncated }`: `words` is sorted by length and capped at `limit` (max 2000), `total` counts every match.

## Development

```sh
yarn install
WORDS_DIR=data/words yarn dev
yarn test      # search index unit tests
yarn run check # svelte-check
yarn run lint
```

The Docker image builds with Node and runs the adapter-node output with Bun (port 3000).
