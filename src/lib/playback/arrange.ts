import type { Timeline, TimelineChord } from './timeline';
import { isDominant } from '../theory/chordTones';
import { DRUMS, type BassStep, type Instrument, type Pattern, type Style } from './styles';

export interface NoteEvent {
	instrument: Instrument;
	/** Beats from the start of the song, swing applied. */
	time: number;
	duration: number;
	/** MIDI note numbers; empty for drums. */
	notes: number[];
	velocity: number;
}

/** Which optional parts play. The piano always does. */
export interface ArrangeOptions {
	bass: boolean;
	drums: boolean;
}

const BASS_RANGE = { low: 28, high: 43 }; // E1 to G2
const COMP_RANGE = { low: 50, high: 74 };
const COMP_CENTRE = 62;
/** Cost per semitone the voicing's centre sits away from COMP_CENTRE, against the cost of moving notes. */
const CENTRE_PULL = 0.3;
/**
 * How much dominant chords like a higher top note: each semitone of height is worth this many
 * semitones of extra hand movement. At 2.5 a G7 after Dm7 (A C F) goes up to D F B rather than
 * B D F. 0 voices dominants like any other chord.
 */
const DOMINANT_LIFT = 2.5;
/**
 * Extra cost per semitone the top note moves, on top of its share of the hand movement. The ear
 * follows the top voice, so it should move least: a held top note beats a smoother inner line.
 * A dominant rising (see DOMINANT_LIFT) is exempt; falling back down afterwards is not.
 */
const TOP_VOICE_WEIGHT = 1;
const DEFAULT_VELOCITY = 0.7;
const DRUM_LENGTH = 0.25;

/** Moves offbeat eighths later: 0 keeps them straight, 1 lands them on the last triplet of the beat. */
export function swingTime(time: number, amount: number): number {
	const beat = Math.floor(time);
	const offset = time - beat;
	const offbeat = 0.5 + amount / 6;
	const swung = offset < 0.5 ? offset * (offbeat / 0.5) : offbeat + (offset - 0.5) * ((1 - offbeat) / 0.5);
	return beat + swung;
}

interface PlacedHit {
	time: number;
	length?: number;
	velocity: number;
}

/**
 * Every hit of a pattern across the song, restarting the cycle at each bar line and dropping hits
 * that fall past the bar's end. With `chords`, chord changes the pattern misses are added too, so
 * every chord is heard.
 */
function placeHits(timeline: Timeline, pattern: Pattern, chords?: TimelineChord[]): PlacedHit[] {
	const hits = new Map<number, PlacedHit>();
	for (const bar of timeline.bars) {
		for (let cycle = 0; cycle < bar.beats; cycle += pattern.cycle) {
			for (const hit of pattern.hits) {
				const offset = cycle + hit.at;
				if (offset >= bar.beats) continue;
				const time = bar.start + offset;
				hits.set(time, { time, length: hit.length, velocity: hit.velocity ?? DEFAULT_VELOCITY });
			}
		}
	}
	for (const chord of chords ?? []) {
		if (!hits.has(chord.start)) hits.set(chord.start, { time: chord.start, velocity: DEFAULT_VELOCITY });
	}
	return [...hits.values()].sort((a, b) => a.time - b.time);
}

function chordAt(chords: TimelineChord[], time: number): TimelineChord | undefined {
	return chords.find((chord) => chord.start <= time && time < chord.end);
}

/** The octave of a pitch class within a range that lies closest to `near`. */
function nearestPitch(pitchClass: number, near: number, range: { low: number; high: number }): number {
	let best = -1;
	for (let pitch = range.low; pitch <= range.high; pitch++) {
		if ((pitch - pitchClass) % 12 === 0 && (best < 0 || Math.abs(pitch - near) < Math.abs(best - near))) {
			best = pitch;
		}
	}
	return best;
}

/** Pitch class the bass plays for a step of the chord, given the next chord for approach notes. */
function bassPitchClass(step: BassStep, chord: TimelineChord, next: TimelineChord | undefined, previous: number) {
	const { root, bass, intervals } = chord.tones;
	const interval = (candidates: number[]) => candidates.find((i) => intervals.includes(i));
	switch (step) {
		case 'root':
			return bass;
		case 'third':
			return root + (interval([3, 4, 5, 2]) ?? 0);
		case 'fifth':
			return root + (interval([7, 6, 8]) ?? 0);
		case 'approach': {
			const target = nearestPitch(next!.tones.bass, previous, BASS_RANGE);
			return previous < target ? target - 1 : target + 1;
		}
	}
}

/** Every close-position voicing of the pitch classes, in each inversion and octave, inside the comping range. */
function closeVoicings(pitchClasses: number[]): number[][] {
	const voicings: number[][] = [];
	pitchClasses.forEach((_, inversion) => {
		const order = [...pitchClasses.slice(inversion), ...pitchClasses.slice(0, inversion)];
		const lowest = COMP_RANGE.low + ((order[0] - COMP_RANGE.low + 120) % 12);
		const notes = [lowest];
		for (const pc of order.slice(1)) {
			const below = notes[notes.length - 1];
			notes.push(below + ((pc - below + 120) % 12 || 12));
		}
		for (let shift = 0; notes[notes.length - 1] + shift <= COMP_RANGE.high; shift += 12) {
			voicings.push(notes.map((n) => n + shift));
		}
	});
	return voicings;
}

/** Semitones from a note to the closest note of a chord. */
const nearest = (note: number, chord: number[]) => Math.min(...chord.map((other) => Math.abs(note - other)));

/**
 * How far the hand moves from one voicing to the next: each new note's distance to the closest old
 * note, plus each old note's distance to the closest new one, so it still works when the number of
 * notes changes. Common tones cost nothing.
 */
function movement(from: number[], to: number[]): number {
	return to.reduce((sum, n) => sum + nearest(n, from), 0) + from.reduce((sum, n) => sum + nearest(n, to), 0);
}

/**
 * Voices a chord so each note moves as little as possible from the previous voicing, with a gentle
 * pull towards the middle of the range so a long progression doesn't creep up or down. Dominant
 * chords lean towards voicings with a higher top note, for more tension before they resolve. Chords with
 * four or more notes drop the root (the bass has it), and a plain fifth goes when there are more.
 */
function voice(chord: TimelineChord, previous: number[] | null): number[] {
	let intervals = chord.tones.intervals;
	if (intervals.length >= 4) intervals = intervals.filter((i) => i !== 0);
	if (intervals.length >= 5) intervals = intervals.filter((i) => i !== 7);
	const pitchClasses = intervals.map((i) => (chord.tones.root + i) % 12);

	const cost = (notes: number[]) => {
		const centre = notes.reduce((sum, n) => sum + n, 0) / notes.length;
		const dominant = isDominant(chord.tones);
		const lift = dominant ? DOMINANT_LIFT * Math.max(...notes) : 0;
		// A dominant rising on purpose isn't a top-voice jump to avoid.
		const topMove = previous ? Math.max(...notes) - Math.max(...previous) : 0;
		const topCost = TOP_VOICE_WEIGHT * (dominant && topMove > 0 ? 0 : Math.abs(topMove));
		const moved = previous ? movement(previous, notes) + topCost : 0;
		return moved + CENTRE_PULL * Math.abs(centre - COMP_CENTRE) - lift;
	};
	return closeVoicings(pitchClasses).reduce((best, notes) => (cost(notes) < cost(best) ? notes : best));
}

/** Turns the song's timeline into the notes a style plays. */
export function arrange(timeline: Timeline, style: Style, options: ArrangeOptions): NoteEvent[] {
	const { chords } = timeline;
	const events: NoteEvent[] = [];
	const add = (instrument: Instrument, hits: PlacedHit[], i: number, notes: number[], fallbackLength: number) => {
		const hit = hits[i];
		const nextTime = hits[i + 1]?.time ?? timeline.length;
		const end = hit.time + Math.min(hit.length ?? Infinity, nextTime - hit.time, fallbackLength);
		const time = swingTime(hit.time, style.swing);
		events.push({ instrument, time, duration: swingTime(end, style.swing) - time, notes, velocity: hit.velocity });
	};

	let previousVoicing: number[] | null = null;
	const comp = placeHits(timeline, style.comp, chords);
	comp.forEach((hit, i) => {
		const chord = chordAt(chords, hit.time);
		if (!chord) return;
		const notes = voice(chord, previousVoicing);
		previousVoicing = notes;
		add('piano', comp, i, notes, Infinity);
	});

	let previousBass = (BASS_RANGE.low + BASS_RANGE.high) / 2;
	const bass = options.bass ? placeHits(timeline, style.bass, chords) : [];
	let stepInChord = 0;
	bass.forEach((hit, i) => {
		const chord = chordAt(chords, hit.time);
		if (!chord) return;
		const next = bass[i + 1] && chordAt(chords, bass[i + 1].time);
		const isChordStart = hit.time === chord.start || i === 0 || chordAt(chords, bass[i - 1].time) !== chord;
		stepInChord = isChordStart ? 0 : stepInChord + 1;
		const step: BassStep = isChordStart
			? 'root'
			: style.bass.approach && next && next !== chord
				? 'approach'
				: style.bass.fill[(stepInChord - 1) % style.bass.fill.length];
		previousBass = nearestPitch(bassPitchClass(step, chord, next, previousBass), previousBass, BASS_RANGE);
		add('bass', bass, i, [previousBass], Infinity);
	});

	if (options.drums) {
		for (const instrument of DRUMS) {
			const pattern = style.drums[instrument];
			if (!pattern) continue;
			const hits = placeHits(timeline, pattern);
			hits.forEach((_, i) => add(instrument, hits, i, [], DRUM_LENGTH));
		}
	}

	return events.sort((a, b) => a.time - b.time);
}
