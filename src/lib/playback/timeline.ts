import type { Song } from '../model/types';
import { getBeatsPerBar, getKey } from '../metadata/fieldRegistry';
import { positionBar } from '../beats/positionBar';
import { resolveChord } from '../theory/chordNotation';
import { chordTones, type ChordTones } from '../theory/chordTones';

/** A chord sounding over a span of the song, in beats from the start (0-based). */
export interface TimelineChord {
	start: number;
	end: number;
	tones: ChordTones;
}

export interface TimelineBar {
	barId: string;
	start: number;
	beats: number;
}

export interface Timeline {
	bars: TimelineBar[];
	chords: TimelineChord[];
	/** Length of the whole song in beats. */
	length: number;
}

/**
 * Lays the song out in time: bars in section order, each chord at the beat the bar view draws it
 * on, lasting until the next chord. A bar whose first chord comes after beat 1 keeps the previous
 * chord sounding until then, but a bar with no chords at all is silent. Chords that don't parse are
 * skipped.
 */
export function songTimeline(song: Song): Timeline {
	const beatsPerBar = getBeatsPerBar(song.metadata);
	const key = getKey(song.metadata);
	const bars: TimelineBar[] = [];
	const starts: { start: number; tones: ChordTones }[] = [];
	/** Where each run of chordless bars begins: chords stop there instead of ringing on. */
	const silences: number[] = [];

	let time = 0;
	for (const bar of song.sections.flatMap((section) => section.bars)) {
		bars.push({ barId: bar.id, start: time, beats: beatsPerBar });
		if (bar.chords.length === 0) silences.push(time);
		for (const { item, position } of positionBar(bar, beatsPerBar).chords) {
			try {
				const { chord } = resolveChord(item.text, item.romanNumerals, key);
				starts.push({ start: time + position - 1, tones: chordTones(chord) });
			} catch (err) {
				console.warn(`Playback skips chord "${item.text}":`, err instanceof Error ? err.message : err);
			}
		}
		time += beatsPerBar;
	}

	const chords = starts.map(({ start, tones }, i) => {
		const next = i + 1 < starts.length ? starts[i + 1].start : time;
		const silence = silences.find((s) => s > start && s < next);
		return { start, end: silence ?? next, tones };
	});
	return { bars, chords, length: time };
}

/** The beat of the song a cursor position stands for (0-based), or 0 when its bar isn't in the song. */
export function timeOf(timeline: Timeline, position: { barId: string; beat: number }): number {
	const bar = timeline.bars.find((b) => b.barId === position.barId);
	return bar ? bar.start + position.beat - 1 : 0;
}

/** The bar playing at a beat of the song. */
export function barAt(timeline: Timeline, time: number): TimelineBar | undefined {
	return timeline.bars.find((bar) => bar.start <= time && time < bar.start + bar.beats);
}
