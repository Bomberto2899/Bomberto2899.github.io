<script lang="ts">
	import type { Metadata } from '../../model/types';
	import { getAccidentalPreference, getKey } from '../../metadata/fieldRegistry';
	import { parseKey } from '../../theory/keyParsing';
	import { formatRomanNumeral } from '../../theory/romanNumerals';
	import { convertChord } from '../../theory/chordNotation';
	import { COLOUR_TONES } from '../../theory/diatonic';
	import { notationMode } from '../../state/notationMode.svelte';
	import { startChordDrag } from '../../editor/chordDrag';
	import ChordLabel from './ChordLabel.svelte';

	let { metadata }: { metadata: Metadata } = $props();

	const DEGREES = [1, 2, 3, 4, 5, 6, 7];

	/** Chosen colour tone per scale degree. */
	let toneIds = $state<string[]>(DEGREES.map(() => 'triad'));

	/** Each degree's chord as a roman numeral, so it follows the key and shows like any bar chord. */
	let chords = $derived.by(() => {
		const key = getKey(metadata);
		const tonality = parseKey(key);
		const accidentalPref = getAccidentalPreference(metadata);
		return DEGREES.map((degree, i) => {
			const tone = COLOUR_TONES.find((t) => t.id === toneIds[i])!;
			const text = formatRomanNumeral(tone.build(tonality, degree), tonality, accidentalPref);
			return { id: `palette-${degree}`, text, romanNumerals: true };
		});
	});

	/** Dropped chords are written in the notation currently shown, like the rest of the sheet you're reading. */
	function onDragStart(event: DragEvent, romanText: string) {
		const toRoman = notationMode.current === 'roman';
		const text = convertChord(
			romanText,
			true,
			toRoman,
			getKey(metadata),
			getAccidentalPreference(metadata)
		);
		startChordDrag(event, { text, romanNumerals: toRoman });
	}
</script>

<aside class="palette">
	<h2>Chords in {getKey(metadata)}</h2>
	<p class="hint">Drag onto a beat</p>
	<ul>
		{#each chords as chord, i (chord.id)}
			<li>
				<div
					class="chip"
					role="button"
					tabindex="-1"
					draggable="true"
					ondragstart={(e) => onDragStart(e, chord.text)}
					title="Drag onto a bar"
				>
					<ChordLabel {chord} {metadata} />
				</div>
				<select bind:value={toneIds[i]} title="Colour tone">
					{#each COLOUR_TONES as tone (tone.id)}
						<option value={tone.id}>{tone.label}</option>
					{/each}
				</select>
			</li>
		{/each}
	</ul>
</aside>

<style>
	.palette {
		position: sticky;
		top: 0.75rem;
		align-self: start;
		width: 12rem;
		margin: 0.75rem 1rem 0 0;
		padding: 0.6rem 0.75rem;
		background: #f7f8fa;
		border: 1px solid #ddd;
		border-radius: 6px;
	}

	h2 {
		margin: 0;
		font-size: 0.75rem;
		font-weight: 600;
		color: #555;
		text-transform: uppercase;
		letter-spacing: 0.03em;
	}

	.hint {
		margin: 0 0 0.5rem;
		font-size: 0.75rem;
		color: #999;
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}

	li {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.chip {
		flex: 1 1 auto;
		padding: 0.15rem 0.5rem;
		background: white;
		border: 1px solid #ccc;
		border-radius: 4px;
		cursor: grab;
		user-select: none;
		white-space: nowrap;
	}

	.chip:hover {
		border-color: #7aa7d9;
	}

	.chip:active {
		cursor: grabbing;
	}

	select {
		flex: 0 0 auto;
		font-size: 0.75rem;
		padding: 0.1rem;
		border: 1px solid #ccc;
		border-radius: 4px;
		background: white;
	}

	@media print {
		.palette {
			display: none;
		}
	}
</style>
