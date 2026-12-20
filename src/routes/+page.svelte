<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, localizeHref, locales, type Locale } from '#lib/paraglide/runtime.js';
	import { normalizeLetters } from '#lib/letters.js';
	import logo from '#lib/images/Logo-h.png';

	type Mode = 'contains' | 'exact';
	/** Words requested per search; the total is still counted. */
	const PAGE_LIMIT = 500;
	const fmt = (n: number) => n.toLocaleString(getLocale());
	type Result = { letters: string; total: number; words: string[]; truncated: boolean };

	let mode: Mode = $state('contains');
	let input = $state('');
	let wordLang: Locale = $state(getLocale());
	let maxLengths: Record<string, number> = $state({});
	let minLen = $state(1);
	let maxLen = $state(0); // 0 = up to the longest word
	let loading = $state(false);
	let errorMessage = $state('');
	let result: Result | null = $state(null);
	let status = $state('');
	let dark = $state(false);

	const letters = $derived(normalizeLetters(input));
	const longest = $derived(maxLengths[wordLang] ?? 30);
	const lengthOptions = $derived(Array.from({ length: longest }, (_, i) => i + 1));

	// The API returns words sorted by length; group them for display.
	const groups = $derived.by(() => {
		const out: { length: number; words: string[] }[] = [];
		for (const word of result?.words ?? []) {
			const last = out.at(-1);
			if (last && last.length === word.length) last.words.push(word);
			else out.push({ length: word.length, words: [word] });
		}
		return out;
	});

	onMount(async () => {
		dark = document.documentElement.classList.contains('dark');
		const entries = await Promise.all(
			locales.map(async (lang) => {
				try {
					const res = await fetch(`/api/findwords/${lang}/maxLength`);
					return [lang, res.ok ? (await res.json()).maxWordLength : 30] as const;
				} catch {
					return [lang, 30] as const;
				}
			})
		);
		maxLengths = Object.fromEntries(entries);
	});

	// Keep the length range valid when the word list changes.
	$effect(() => {
		if (maxLen > longest) maxLen = 0;
		if (minLen > longest) minLen = 1;
	});

	async function search(event?: SubmitEvent) {
		event?.preventDefault();
		errorMessage = '';
		if (!letters) {
			errorMessage = m.letters_required();
			return;
		}
		loading = true;
		// a plain object: a local URLSearchParams trips svelte/prefer-svelte-reactivity
		const query: Record<string, string> = { limit: String(PAGE_LIMIT) };
		if (mode === 'contains') {
			query.min = String(minLen);
			if (maxLen) query.max = String(maxLen);
		}
		const path = `/api/findwords/${wordLang}/${letters}${mode === 'exact' ? '/unscramble' : ''}`;
		try {
			const res = await fetch(`${path}?${new URLSearchParams(query)}`);
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			result = await res.json();
		} catch (error) {
			console.error('search failed', error);
			result = null;
			errorMessage = m.error_generic();
		} finally {
			loading = false;
		}
	}

	async function copy(word: string) {
		try {
			await navigator.clipboard.writeText(word);
			status = m.copied({ word });
			setTimeout(() => (status = ''), 1500);
		} catch {
			// clipboard not available (http, permissions): nothing to do
		}
	}

	function toggleTheme() {
		dark = !dark;
		document.documentElement.classList.toggle('dark', dark);
		try {
			localStorage.setItem('theme', dark ? 'dark' : 'light');
		} catch {
			// storage blocked: the choice just is not remembered
		}
	}

	const segment =
		'flex-1 rounded-lg px-3 py-2 text-sm font-medium transition text-stone-600 hover:text-stone-900 aria-checked:bg-white aria-checked:text-stone-900 aria-checked:shadow-sm dark:text-stone-400 dark:hover:text-stone-100 dark:aria-checked:bg-stone-700 dark:aria-checked:text-white';
	const field =
		'w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 shadow-xs transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 focus:outline-none dark:border-stone-700 dark:bg-stone-900';
	const label = 'mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300';
</script>

<svelte:head>
	<title>WordWiz</title>
	<meta name="description" content={m.tagline()} />
</svelte:head>

<header
	class="border-b border-stone-200 bg-white/80 backdrop-blur dark:border-stone-800 dark:bg-stone-900/80"
>
	<div class="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3">
		<!-- eslint-disable svelte/no-navigation-without-resolve -- localizeHref returns the full path; the app has no base path -->
		<a href={localizeHref('/')} class="flex items-center gap-3" data-sveltekit-reload>
			<img src={logo} alt="Reinegger" class="h-6 w-auto sm:h-7" />
		</a>
		<div class="flex items-center gap-2">
			<nav
				aria-label={m.ui_language()}
				class="flex rounded-lg bg-stone-100 p-0.5 dark:bg-stone-800"
			>
				{#each locales as lang (lang)}
					<a
						href={localizeHref(page.url.pathname, { locale: lang })}
						hreflang={lang}
						data-sveltekit-reload
						aria-current={lang === getLocale() ? 'page' : undefined}
						class="rounded-md px-2.5 py-1 text-xs font-semibold text-stone-500 uppercase hover:text-stone-900 aria-[current=page]:bg-white aria-[current=page]:text-stone-900 aria-[current=page]:shadow-sm dark:text-stone-400 dark:hover:text-white dark:aria-[current=page]:bg-stone-700 dark:aria-[current=page]:text-white"
						>{lang}</a
					>
				{/each}
			</nav>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
			<button
				type="button"
				onclick={toggleTheme}
				aria-label={m.theme_toggle()}
				title={m.theme_toggle()}
				class="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-white"
			>
				{#if dark}
					<svg
						class="size-5"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						aria-hidden="true"
						><circle cx="12" cy="12" r="4" /><path
							d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
						/></svg
					>
				{:else}
					<svg
						class="size-5"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg
					>
				{/if}
			</button>
		</div>
	</div>
</header>

<main class="mx-auto max-w-3xl px-4 pt-10 pb-16 sm:pt-14">
	<div class="mb-8 text-center">
		<h1 class="text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl dark:text-white">
			Word<span class="text-brand-600 dark:text-brand-400">Wiz</span>
		</h1>
		<p class="mt-2 text-stone-600 dark:text-stone-400">{m.tagline()}</p>
	</div>

	<form
		onsubmit={search}
		class="space-y-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7 dark:border-stone-800 dark:bg-stone-900"
	>
		<div>
			<div
				role="radiogroup"
				aria-label={m.mode_label()}
				class="flex gap-1 rounded-xl bg-stone-100 p-1 dark:bg-stone-800"
			>
				<button
					type="button"
					role="radio"
					aria-checked={mode === 'contains'}
					class={segment}
					onclick={() => (mode = 'contains')}>{m.mode_contains()}</button
				>
				<button
					type="button"
					role="radio"
					aria-checked={mode === 'exact'}
					class={segment}
					onclick={() => (mode = 'exact')}>{m.mode_unscramble()}</button
				>
			</div>
			<p class="mt-2 text-sm text-stone-500 dark:text-stone-400">
				{mode === 'contains' ? m.mode_contains_hint() : m.mode_unscramble_hint()}
			</p>
		</div>

		<div>
			<label for="letters" class={label}>{m.letters_label()}</label>
			<div class="relative">
				<input
					id="letters"
					name="letters"
					bind:value={input}
					placeholder={m.letters_placeholder()}
					autocomplete="off"
					autocapitalize="off"
					spellcheck="false"
					class="{field} pr-20 font-mono text-lg tracking-wider"
				/>
				{#if input}
					<button
						type="button"
						onclick={() => {
							input = '';
							result = null;
						}}
						class="absolute inset-y-0 right-2 my-auto h-8 rounded-lg px-2 text-sm text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-stone-800 dark:hover:text-white"
						>{m.clear()}</button
					>
				{/if}
			</div>
			<div class="mt-3 flex min-h-10 flex-wrap gap-1.5" aria-hidden="true">
				{#each letters as letter, i (i)}
					<span
						class="border-brand-300 bg-brand-100 text-brand-900 dark:border-brand-700 dark:bg-brand-900/60 dark:text-brand-100 grid size-10 place-items-center rounded-lg border-b-4 font-mono text-lg font-bold uppercase shadow-xs"
						>{letter}</span
					>
				{/each}
			</div>
		</div>

		<div class="grid gap-5 sm:grid-cols-2">
			<div>
				<span class={label} id="wordlist-label">{m.wordlist_label()}</span>
				<div
					role="radiogroup"
					aria-labelledby="wordlist-label"
					class="flex gap-1 rounded-xl bg-stone-100 p-1 dark:bg-stone-800"
				>
					{#each locales as lang (lang)}
						<button
							type="button"
							role="radio"
							aria-checked={wordLang === lang}
							class={segment}
							onclick={() => (wordLang = lang)}
						>
							{lang === 'de' ? m.lang_de() : m.lang_en()}
						</button>
					{/each}
				</div>
			</div>

			{#if mode === 'contains'}
				<fieldset>
					<legend class={label}>{m.length_label()}</legend>
					<div class="flex items-center gap-2">
						<select bind:value={minLen} aria-label={m.length_min()} class={field}>
							{#each lengthOptions as n (n)}
								<option value={n} disabled={maxLen > 0 && n > maxLen}>{n}</option>
							{/each}
						</select>
						<span class="text-stone-400">–</span>
						<select bind:value={maxLen} aria-label={m.length_max()} class={field}>
							<option value={0}>{longest}</option>
							{#each lengthOptions.slice(0, -1) as n (n)}
								<option value={n} disabled={n < minLen}>{n}</option>
							{/each}
						</select>
					</div>
				</fieldset>
			{/if}
		</div>

		{#if errorMessage}
			<p
				role="alert"
				class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300"
			>
				{errorMessage}
			</p>
		{/if}

		<button
			type="submit"
			disabled={loading}
			class="bg-brand-600 hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-600 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold text-white shadow-sm transition disabled:opacity-70"
		>
			{#if loading}
				<span class="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
				></span>
				{m.searching()}
			{:else}
				{m.search()}
			{/if}
		</button>
	</form>

	<section aria-live="polite" class="mt-8">
		{#if result}
			<div class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
				<h2 class="text-lg font-semibold text-stone-900 dark:text-white">
					{result.total ? m.results_count({ count: fmt(result.total) }) : m.no_results()}
				</h2>
				{#if status}<span class="text-brand-700 dark:text-brand-300 text-sm">{status}</span>{/if}
			</div>
			{#if result.truncated}
				<p
					class="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
				>
					{m.results_truncated({ shown: fmt(result.words.length), count: fmt(result.total) })}
				</p>
			{/if}
			<div class="space-y-6">
				{#each groups as group (group.length)}
					<div>
						<h3
							class="mb-2 flex items-center gap-2 text-sm font-semibold tracking-wide text-stone-500 uppercase dark:text-stone-400"
						>
							{m.length_group({ length: group.length })}
							<span
								class="rounded-full bg-stone-200 px-2 py-0.5 text-xs text-stone-700 dark:bg-stone-800 dark:text-stone-300"
								>{group.words.length}</span
							>
						</h3>
						<ul class="flex flex-wrap gap-1.5">
							{#each group.words as word (word)}
								<li>
									<button
										type="button"
										onclick={() => copy(word)}
										class="hover:border-brand-400 hover:bg-brand-50 dark:hover:border-brand-600 dark:hover:bg-brand-900/30 rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-mono text-sm text-stone-800 transition dark:border-stone-800 dark:bg-stone-900 dark:text-stone-200"
										>{word}</button
									>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</div>
		{/if}
	</section>
</main>
