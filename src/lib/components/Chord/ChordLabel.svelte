<script lang="ts">
	import type { ChordEvent, Metadata } from '../../model/types';
	import { getAccidentalPreference, getKey } from '../../metadata/fieldRegistry';
	import { convertChord } from '../../theory/chordNotation';
	import { notationMode } from '../../state/notationMode.svelte';

	let { chord, metadata }: { chord: ChordEvent; metadata: Metadata } = $props();

	let displayText = $derived.by(() => {
		try {
			return convertChord(
				chord.text,
				chord.romanNumerals,
				notationMode.current === 'roman',
				getKey(metadata),
				getAccidentalPreference(metadata)
			);
		} catch {
			return chord.text;
		}
	});
</script>

<span class="chord" class:roman={notationMode.current === 'roman'}>
	{displayText}
</span>

<style>
	.chord {
		font-weight: 700;
		color: var(--chord-color, #1a4d8f);
	}

	.chord.roman {
		font-style: italic;
	}
</style>
