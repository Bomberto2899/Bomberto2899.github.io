<script lang="ts">
	import type { Bar, Metadata } from '../../model/types';
	import { getBeatsPerBar } from '../../metadata/fieldRegistry';
	import { positionBar } from '../../beats/positionBar';
	import ChordLabel from '../Chord/ChordLabel.svelte';
	import { player } from '../../playback/player.svelte';
	import { playbackCursor } from '../../playback/cursor.svelte';
	import { songStore } from '../../state/songStore.svelte';
	import PlayCursor from './PlayCursor.svelte';
	import { placeTokens } from '../../utils/placeTokens';
	import { beatSlots } from '../../beats/beatSlots';
	import {
		isChordDrag,
		isCopyDrop,
		readChordDrag,
		startChordDrag,
		type DraggedChord
	} from '../../editor/chordDrag.svelte';

	let {
		bar,
		barNumber,
		metadata,
		onChordDrop
	}: {
		bar: Bar;
		barNumber: number;
		metadata: Metadata;
		/**
		 * When set, the bar's chords can be dragged and chords can be dropped on it; called with the
		 * beat under the pointer and whether the drop should copy rather than move.
		 */
		onChordDrop?: (chord: DraggedChord, beat: number, copy: boolean) => void;
	} = $props();

	let beatsPerBar = $derived(getBeatsPerBar(metadata));
	let positioned = $derived(positionBar(bar, beatsPerBar));
	let dropBeat = $state<number | null>(null);

	function beatUnderPointer(event: DragEvent): number {
		const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const beat = Math.floor(((event.clientX - rect.left) / rect.width) * beatsPerBar) + 1;
		return Math.min(Math.max(beat, 1), beatsPerBar);
	}

	function onDragOver(event: DragEvent) {
		if (!onChordDrop || !isChordDrag(event)) return;
		event.preventDefault();
		if (event.dataTransfer) {
			const canMove = event.dataTransfer.effectAllowed === 'copyMove';
			event.dataTransfer.dropEffect = canMove && !isCopyDrop(event) ? 'move' : 'copy';
		}
		dropBeat = beatUnderPointer(event);
	}

	function onDrop(event: DragEvent) {
		dropBeat = null;
		const chord = onChordDrop && readChordDrag(event);
		if (!chord) return;
		event.preventDefault();
		onChordDrop!(chord, beatUnderPointer(event), isCopyDrop(event));
	}

	let playing = $derived(player.currentBarId === bar.id);
	/** The playback cursor's beat when it's in this bar. */
	let cursorBeat = $derived.by(() => {
		const cursor = playbackCursor.resolve(songStore.song);
		return cursor?.barId === bar.id ? cursor.beat : null;
	});
	let barElement = $state<HTMLElement | undefined>(undefined);

	$effect(() => {
		if (playing) barElement?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
	});

	let chordSlots = $derived(beatSlots(positioned.chords.map((c) => c.position), beatsPerBar));
	let lyricSlots = $derived(beatSlots(positioned.lyrics.map((l) => l.position), beatsPerBar));

	function leftPercent(position: number): string {
		return `${((position - 1) / beatsPerBar) * 100}%`;
	}
</script>

<div class="bar" class:playing bind:this={barElement} style:--beats-per-bar={beatsPerBar}>
	<div class="bar-number">{barNumber}</div>
	<div
		class="bar-track"
		role="group"
		ondragover={onDragOver}
		ondragleave={(e) => {
			// Moving onto a chord or lyric inside the track also fires dragleave; ignore those.
			if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) dropBeat = null;
		}}
		ondrop={onDrop}
		data-cursor-bar={bar.id}
		data-cursor-beats={beatsPerBar}
	>
		{#each Array(beatsPerBar + 1) as _, i}
			<div class="gridline" style:left="{(i / beatsPerBar) * 100}%"></div>
		{/each}
		{#if cursorBeat !== null}
			<PlayCursor left={leftPercent(cursorBeat)} />
		{/if}
		{#if dropBeat !== null}
			<div
				class="drop-beat"
				style:left={leftPercent(dropBeat)}
				style:width="{100 / beatsPerBar}%"
			></div>
		{/if}
		<div class="chord-row" {@attach placeTokens({ align: 'center' })}>
			{#each positioned.chords as positionedChord, i (positionedChord.item.id)}
				{@const chord = positionedChord.item}
				<div
					class="token"
					class:draggable={!!onChordDrop}
					style:--slot-start={chordSlots[i].start}
					style:--slot-end={chordSlots[i].end}
					role="presentation"
					draggable={!!onChordDrop}
					ondragstart={(e) =>
						startChordDrag(e, { text: chord.text, romanNumerals: chord.romanNumerals, sourceId: chord.id })}
				>
					<ChordLabel chord={positionedChord.item} {metadata} />
				</div>
			{/each}
		</div>
		<div class="lyric-row" {@attach placeTokens({ align: 'start' })}>
			{#each positioned.lyrics as positionedLyric, i (positionedLyric.item.id)}
				<div class="token" style:--slot-start={lyricSlots[i].start} style:--slot-end={lyricSlots[i].end}>
					<span class="lyric">{positionedLyric.item.text}</span>
				</div>
			{/each}
		</div>
	</div>
</div>

<style>
	.bar {
		display: flex;
		align-items: stretch;
		gap: 0.5rem;
		padding: 0.5rem 0;
		break-inside: avoid;
	}

	.bar-number {
		flex: 0 0 1.75rem;
		color: var(--text-faint);
		font-size: 0.8rem;
		padding-top: 0.15rem;
		text-align: right;
	}

	.bar-track {
		position: relative;
		flex: 1 1 auto;
		min-width: calc(2.4rem * var(--beats-per-bar));
		min-height: 3.4rem;
		border-left: 1px solid var(--bar-line);
		border-right: 1px solid var(--bar-line);
		/* No side padding: the chord and lyric rows span exactly the beats the gridlines mark. */
		padding: 0.15rem 0;
	}

	.bar.playing .bar-track {
		background: var(--accent-tint);
		box-shadow: inset 0 -2px 0 var(--accent);
	}

	.gridline {
		position: absolute;
		top: 0;
		bottom: 0;
		width: 1px;
		background: var(--gridline);
	}

	.drop-beat {
		position: absolute;
		top: 0;
		bottom: 0;
		background: var(--accent-tint);
		pointer-events: none;
	}

	.chord-row,
	.lyric-row {
		position: relative;
		height: 1.4rem;
	}

	/* Placed in its beat slot by placeTokens; until then, at the slot's start. */
	.token {
		position: absolute;
		top: 0;
		left: calc(var(--slot-start) * 100%);
		white-space: nowrap;
	}

	.token.draggable {
		cursor: grab;
	}

	.lyric {
		color: var(--text);
	}
</style>
