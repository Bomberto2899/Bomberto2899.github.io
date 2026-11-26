<script lang="ts">
	import type { Metadata } from '../../model/types';
	import { getAccidentalPreference, getKey } from '../../metadata/fieldRegistry';
	import { parseKey } from '../../theory/keyParsing';
	import { formatRomanNumeral } from '../../theory/romanNumerals';
	import { convertChord, typesetChord } from '../../theory/chordNotation';
	import { COLOUR_TONES } from '../../theory/diatonic';
	import { notationMode } from '../../state/notationMode.svelte';
	import { startChordDrag } from '../../editor/chordDrag.svelte';
	import ChordLabel from './ChordLabel.svelte';
	import { viewOptions } from '../../state/viewOptions.svelte';
	import { genie } from '../../utils/genie';

	/** Where the palette goes when minimised: the Chords button in the toolbar. */
	const PALETTE_DOCK = '[data-palette-dock]';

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

	/** The panel floats; drag its header to move it. Where it was left is remembered. */
	const POSITION_KEY = 'leadsheet-tool:chord-palette-position';

	let panel: HTMLElement;
	let position = $state<{ x: number; y: number } | null>(readPosition());
	let grab: { dx: number; dy: number } | null = null;

	function readPosition(): { x: number; y: number } | null {
		try {
			const stored = JSON.parse(localStorage.getItem(POSITION_KEY) ?? 'null');
			return typeof stored?.x === 'number' && typeof stored?.y === 'number' ? stored : null;
		} catch {
			return null;
		}
	}

	/** Keeps the panel fully on screen, so it can't be lost off an edge or after a resize. */
	function clamp(x: number, y: number) {
		const maxX = Math.max(0, window.innerWidth - panel.offsetWidth);
		const maxY = Math.max(0, window.innerHeight - panel.offsetHeight);
		return { x: Math.min(Math.max(0, x), maxX), y: Math.min(Math.max(0, y), maxY) };
	}

	function onGrab(event: PointerEvent) {
		// Buttons in the header (minimise) are clicked, not dragged.
		if (event.button !== 0 || (event.target as Element).closest('button')) return;
		const rect = panel.getBoundingClientRect();
		grab = { dx: event.clientX - rect.left, dy: event.clientY - rect.top };
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		event.preventDefault();
	}

	function onMove(event: PointerEvent) {
		if (!grab) return;
		position = clamp(event.clientX - grab.dx, event.clientY - grab.dy);
	}

	function onRelease() {
		if (!grab) return;
		grab = null;
		try {
			localStorage.setItem(POSITION_KEY, JSON.stringify(position));
		} catch {
			// Only a panel position; losing it is harmless.
		}
	}

	function onResize() {
		if (position) position = clamp(position.x, position.y);
	}
</script>

<svelte:window onresize={onResize} />

<aside
	class="palette"
	bind:this={panel}
	style:left={position ? `${position.x}px` : undefined}
	style:top={position ? `${position.y}px` : undefined}
	style:right={position ? 'auto' : undefined}
	transition:genie|global={{ target: PALETTE_DOCK }}
>
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<header
		class="handle"
		title="Drag to move"
		onpointerdown={onGrab}
		onpointermove={onMove}
		onpointerup={onRelease}
		onpointercancel={onRelease}
	>
		<h2>Chords in {typesetChord(getKey(metadata))}</h2>
		<span class="grip" aria-hidden="true">⠿</span>
		<button
			class="minimise"
			title="Minimise to the toolbar"
			aria-label="Minimise chord palette"
			onclick={() => viewOptions.set('showChordPalette', false)}
		></button>
	</header>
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
		position: fixed;
		top: 8rem;
		right: 1rem;
		z-index: 10;
		width: 12rem;
		padding: 0.6rem 0.75rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		box-shadow: 0 2px 8px var(--shadow);
	}

	.handle {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.4rem;
		margin: -0.6rem -0.75rem 0;
		padding: 0.6rem 0.75rem 0;
		cursor: move;
		user-select: none;
		touch-action: none;
	}

	.grip {
		margin-left: auto;
		color: var(--text-ghost);
		font-size: 0.9rem;
		line-height: 1;
	}

	/* A macOS-style yellow minimise light that shows its "–" on hover. */
	.minimise {
		flex: 0 0 auto;
		width: 0.8rem;
		height: 0.8rem;
		padding: 0;
		border: 1px solid #d9a420;
		border-radius: 50%;
		background: #febc2e;
		cursor: pointer;
		position: relative;
	}

	.minimise:hover::after {
		content: '';
		position: absolute;
		inset: 50% 0.15rem auto;
		height: 1.5px;
		margin-top: -0.75px;
		background: #8a5a00;
	}

	.handle:hover .grip {
		color: var(--accent-soft);
	}

	h2 {
		margin: 0;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--text-muted);
	}

	.hint {
		margin: 0 0 0.5rem;
		font-size: 0.75rem;
		color: var(--text-faint);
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
		background: var(--field-bg);
		border: 1px solid var(--border-strong);
		border-radius: 4px;
		cursor: grab;
		user-select: none;
		white-space: nowrap;
	}

	.chip:hover {
		border-color: var(--accent-soft);
	}

	.chip:active {
		cursor: grabbing;
	}

	select {
		flex: 0 0 auto;
		font-size: 0.75rem;
		padding: 0.1rem;
		border: 1px solid var(--border-strong);
		border-radius: 4px;
		background: var(--field-bg);
	}

	@media print {
		.palette {
			display: none;
		}
	}
</style>
