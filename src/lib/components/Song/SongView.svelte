<script lang="ts">
	import { songStore } from '../../state/songStore.svelte';
	import MetadataPanel from '../Metadata/MetadataPanel.svelte';
	import SongHeader from './SongHeader.svelte';
	import SectionView from './SectionView.svelte';
	import FormGraph from './FormGraph.svelte';
	import { viewOptions } from '../../state/viewOptions.svelte';

	let song = $derived(songStore.song);

	/** Bar numbers run continuously across sections. */
	let firstBarNumbers = $derived.by(() => {
		let next = 1;
		return song.sections.map((section) => {
			const first = next;
			next += section.bars.length;
			return first;
		});
	});
</script>

<!-- Everything above the bars stays on screen; an exported PDF holds only the music. -->
<div class="above-music">
	<SongHeader metadata={song.metadata} />
	{#if viewOptions.get('showFormGraph')}
		<FormGraph sections={song.sections} />
	{/if}
	<MetadataPanel metadata={song.metadata} />
</div>

<div class="bars">
	{#each song.sections as section, i (section.id)}
		<SectionView {section} firstBarNumber={firstBarNumbers[i]} metadata={song.metadata} />
	{/each}

	{#if song.sections.length === 0}
		<p class="empty">No bars yet — upload a leadsheet or add a section or bar to get started.</p>
	{/if}
</div>

<style>
	/* As wide as a full line of bars, centred; headers and buttons stay aligned with the bars. */
	.bars {
		width: fit-content;
		max-width: 100%;
		margin: 0 auto;
		padding: 0.5rem 1rem 2rem;
	}

	@media print {
		.above-music {
			display: none;
		}

		.bars {
			padding: 0;
		}
	}

	.empty {
		color: var(--text-faint);
		font-size: 0.9rem;
	}
</style>
