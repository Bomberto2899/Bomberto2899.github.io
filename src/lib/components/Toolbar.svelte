<script lang="ts">
	import { songStore } from '../state/songStore.svelte';
	import { createBlankSong } from '../model/blankSong';
	import { downloadSong } from '../persistence/download';
	import { exportPdf } from '../persistence/exportPdf';
	import { parseUploadedFile } from '../persistence/upload';
	import ErrorBanner from './Common/ErrorBanner.svelte';
	import HelpPanel from './HelpPanel.svelte';
	import PlaybackBar from './PlaybackBar.svelte';
	import { viewOptions } from '../state/viewOptions.svelte';

	let fileInput = $state<HTMLInputElement | undefined>(undefined);
	let uploadError = $state<string | null>(null);
	let helpOpen = $state(false);

	function triggerUpload() {
		fileInput?.click();
	}

	function addSection() {
		songStore.addSection(`Section ${songStore.song.sections.length + 1}`);
	}

	function clearSong() {
		if (confirm('Clear the current leadsheet? This removes all sections and bars and resets metadata to defaults.')) {
			songStore.load(createBlankSong());
			uploadError = null;
		}
	}

	async function onFileSelected(event: Event) {
		const input = event.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		try {
			const song = await parseUploadedFile(file);
			songStore.load(song);
			uploadError = null;
		} catch (err) {
			uploadError = err instanceof Error ? err.message : 'Could not parse this file';
		} finally {
			input.value = '';
		}
	}
</script>

<div class="toolbar">
	<div class="actions">
		<button onclick={addSection}>+ Add section</button>
		<button onclick={() => songStore.addBar()}>+ Add bar</button>
		<button onclick={triggerUpload}>Upload leadsheet…</button>
		<button onclick={() => downloadSong(songStore.song)}>Download leadsheet</button>
		<button onclick={() => exportPdf(songStore.song)}>Export PDF…</button>
		<button class="danger" onclick={clearSong}>Clear</button>
		<!-- The chord palette minimises into this button and opens back out of it. -->
		<button
			data-palette-dock
			class:active={viewOptions.get('showChordPalette')}
			aria-pressed={viewOptions.get('showChordPalette')}
			onclick={() => viewOptions.set('showChordPalette', !viewOptions.get('showChordPalette'))}
		>
			♪ Chords
		</button>
		<button class:active={helpOpen} onclick={() => (helpOpen = !helpOpen)} aria-expanded={helpOpen}>
			Help
		</button>
		<input
			bind:this={fileInput}
			type="file"
			accept=".xml,text/xml,application/xml"
			hidden
			onchange={onFileSelected}
		/>
		<PlaybackBar />
	</div>
	{#if helpOpen}
		<HelpPanel onClose={() => (helpOpen = false)} />
	{/if}
	{#if uploadError}
		<ErrorBanner message={uploadError} />
	{/if}
</div>

<style>
	.toolbar {
		padding: 0.5rem 1rem;
		border-bottom: 1px solid var(--border);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.actions :global(button) {
		font-size: 0.85rem;
		padding: 0.4rem 0.7rem;
		border: 1px solid var(--border-strong);
		border-radius: 4px;
		background: var(--field-bg);
		cursor: pointer;
		white-space: nowrap;
	}

	.actions :global(button:hover) {
		background: var(--hover-bg);
	}

	.actions :global(button.active) {
		background: var(--accent-fill);
		border-color: var(--accent-fill);
		color: var(--on-accent);
	}

	button.danger:hover {
		background: var(--error-bg);
		border-color: var(--error-border);
		color: var(--error-text);
	}

	@media print {
		.toolbar {
			display: none;
		}
	}
</style>
