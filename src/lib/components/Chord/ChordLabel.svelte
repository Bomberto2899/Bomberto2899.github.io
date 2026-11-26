<script lang="ts">
	import type { ChordEvent, Metadata } from '../../model/types';
	import { getAccidentalPreference, getKey } from '../../metadata/fieldRegistry';
	import { chordDegrees, convertChord, typesetChord } from '../../theory/chordNotation';
	import { notationMode } from '../../state/notationMode.svelte';
	import { viewOptions } from '../../state/viewOptions.svelte';

	/** One colour per scale degree, I to VII. Arbitrary, just distinct and readable on white. */
	const DEGREE_COLOURS = ['#1a4d8f', '#2a9d8f', '#8e44ad', '#2e7d32', '#c0392b', '#d35400', '#a07800'];

	interface Part {
		text: string;
		colour?: string;
	}

	let { chord, metadata }: { chord: ChordEvent; metadata: Metadata } = $props();

	/** The chord, then its slash bass (if any), each coloured by its own scale degree. */
	let parts = $derived.by((): Part[] => {
		const key = getKey(metadata);
		const accidentalPref = getAccidentalPreference(metadata);
		try {
			const text = convertChord(
				chord.text,
				chord.romanNumerals,
				notationMode.current === 'roman',
				key,
				accidentalPref
			);
			const degrees = chordDegrees(chord.text, chord.romanNumerals, key, accidentalPref);
			const colourOf = (degree: number) =>
				viewOptions.get('colourDegrees') ? DEGREE_COLOURS[degree - 1] : undefined;
			if (degrees.bass === undefined) return [{ text, colour: colourOf(degrees.root) }];
			// In both notations the bass is written after the last slash (C/E, I/3).
			const slash = text.lastIndexOf('/');
			return [
				{ text: text.slice(0, slash), colour: colourOf(degrees.root) },
				{ text: text.slice(slash), colour: colourOf(degrees.bass) }
			];
		} catch {
			return [{ text: chord.text }];
		}
	});
</script>

<span class="chord" class:roman={notationMode.current === 'roman'}
	>{#each parts as part, i (i)}<span style:--chord-color={part.colour}>{typesetChord(part.text)}</span
		>{/each}</span
>

<style>
	.chord span {
		font-weight: 700;
		color: var(--chord-color, #1a4d8f);
	}

	.chord.roman {
		font-style: italic;
	}
</style>
