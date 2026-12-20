<script lang="ts">
	import { getLocale, setLocale, type Locale } from '#lib/paraglide/runtime.js';
    import { Toggle } from 'flowbite-svelte'

	// setLocale navigates to the localized URL (full page load).
	export function switchToLanguage(newLanguage: Locale) {
		setLocale(newLanguage);
	}

	let lang: Locale = $state(getLocale());

	function handleToggle(e: Event) {
		const target = e.target as HTMLInputElement;
		lang = target.checked ? 'de' : 'en'
		switchToLanguage(lang)
	}

    let checked = $derived(lang === 'de')
</script>

<div class="flex flex-row justify-center items-center gap-4">
    <span class="text-sm text-gray-500">EN</span>
    <Toggle 
        checked={checked}
        on:change={handleToggle}
    >
    </Toggle>
    <span class="text-sm text-gray-500">DE</span>
</div>
