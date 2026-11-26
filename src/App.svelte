<script lang="ts">
	import exampleXml from '../leadsheet-example.xml?raw';
	import { songStore } from './lib/state/songStore.svelte';
	import { parseSong } from './lib/xml/parseSong';
	import { autosave, autosaveNow, restoreAutosaved } from './lib/persistence/localStorageAutosave';
	import Toolbar from './lib/components/Toolbar.svelte';
	import SongView from './lib/components/Song/SongView.svelte';
	import ChordPalette from './lib/components/Chord/ChordPalette.svelte';
	import { viewOptions } from './lib/state/viewOptions.svelte';

	const restored = restoreAutosaved();
	songStore.load(restored ?? parseSong(exampleXml));

	$effect(() => {
		// Snapshotting reads the whole song, so the effect re-runs on any nested edit, not just a reload.
		autosave($state.snapshot(songStore.song));
	});

	// The Theme option picks the colour set; "system" follows the browser/system, live.
	$effect(() => {
		const theme = viewOptions.get('theme');
		const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
		const apply = () => {
			const dark = theme === 'dark' || (theme === 'system' && systemDark.matches);
			document.documentElement.dataset.theme = dark ? 'dark' : 'light';
		};
		apply();
		systemDark.addEventListener('change', apply);
		return () => systemDark.removeEventListener('change', apply);
	});

	// The debounced autosave above can otherwise lose an edit made just before a reload/close.
	function flushAutosave() {
		autosaveNow(songStore.song);
	}
</script>

<svelte:window onbeforeunload={flushAutosave} />

<div class="layout">
	<main>
		<header>
			<h1>Leadsheet</h1>
		</header>
		<Toolbar />
		<SongView />
	</main>
	{#if viewOptions.get('showChordPalette')}
		<ChordPalette metadata={songStore.song.metadata} />
	{/if}
</div>

<style>
	/* The page fills the window; the chord palette floats on top of it. */
	main {
		min-width: 0;
	}

	header {
		padding: 0.75rem 1rem 0;
	}

	@media print {
		header {
			display: none;
		}
	}

	h1 {
		font-size: 1.1rem;
		font-weight: 600;
		margin: 0;
		color: var(--text);
	}
</style>
