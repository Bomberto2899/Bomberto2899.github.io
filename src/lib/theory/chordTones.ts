import { QUALITY_INTERVALS, type Chord } from './chords';

/** The pitches a chord sounds: root and bass as pitch classes, the rest as semitones above the root. */
export interface ChordTones {
	root: number;
	bass: number;
	intervals: number[];
}

/** Stands for the chord's seventh: a diminished seventh (9) on a dim chord, a minor seventh (10) otherwise. */
const SEVENTH = -1;

interface ExtensionToken {
	token: string;
	add?: number[];
	/** Replaces the third (sus chords). */
	third?: number;
	/** Replaces the fifth (b5, #5). */
	fifth?: number;
	/** Drops the fifth (alt). */
	noFifth?: boolean;
}

/** What each piece of an extension adds, longest token first so "maj9" wins over "9". */
const EXTENSION_TOKENS: ExtensionToken[] = [
	{ token: 'maj13', add: [11, 14, 21] },
	{ token: 'maj11', add: [11, 14, 17] },
	{ token: 'maj9', add: [11, 14] },
	{ token: 'maj7', add: [11] },
	{ token: 'maj', add: [11] },
	{ token: 'add13', add: [21] },
	{ token: 'add11', add: [17] },
	{ token: 'add9', add: [14] },
	{ token: 'add2', add: [14] },
	{ token: 'sus2', third: 2 },
	{ token: 'sus4', third: 5 },
	{ token: 'sus', third: 5 },
	{ token: 'alt', add: [SEVENTH, 13, 15, 20], noFifth: true },
	{ token: '6/9', add: [9, 14] },
	{ token: '69', add: [9, 14] },
	{ token: 'b13', add: [20] },
	{ token: '#11', add: [18] },
	{ token: 'b9', add: [13] },
	{ token: '#9', add: [15] },
	{ token: 'b5', fifth: 6 },
	{ token: '#5', fifth: 8 },
	{ token: '13', add: [SEVENTH, 14, 21] },
	{ token: '11', add: [SEVENTH, 14, 17] },
	{ token: '9', add: [SEVENTH, 14] },
	{ token: '7', add: [SEVENTH] },
	{ token: '6', add: [9] }
];

const THIRDS = [3, 4];
const FIFTHS = [6, 7, 8];

/**
 * Works out the notes of a chord from its quality and extension. Text in the extension that isn't
 * a known token (brackets, commas, typos) is skipped, so anything parseable still sounds its triad.
 */
export function chordTones(chord: Chord): ChordTones {
	const base = QUALITY_INTERVALS[chord.quality];
	const seventh = chord.quality === 'dim' ? 9 : 10;
	let third = base.find((i) => THIRDS.includes(i))!;
	let fifth: number | null = base.find((i) => FIFTHS.includes(i))!;
	const extra = new Set(base.filter((i) => i !== 0 && i !== third && i !== fifth));

	let rest = chord.extension;
	while (rest.length > 0) {
		const match = EXTENSION_TOKENS.find(({ token }) => rest.startsWith(token));
		if (!match) {
			rest = rest.slice(1);
			continue;
		}
		match.add?.forEach((i) => extra.add(i === SEVENTH ? seventh : i));
		if (match.third !== undefined) third = match.third;
		if (match.fifth !== undefined) fifth = match.fifth;
		if (match.noFifth) fifth = null;
		rest = rest.slice(match.token.length);
	}

	// A maj7 on a chord that also has a dominant seventh means the major one (C7maj is not a thing).
	if (extra.has(11)) extra.delete(10);

	const intervals = [0, third, ...(fifth === null ? [] : [fifth]), ...extra];
	return {
		root: chord.rootSemitone,
		bass: chord.bassSemitone ?? chord.rootSemitone,
		intervals: [...new Set(intervals)].sort((a, b) => a - b)
	};
}

/** A dominant seventh chord (G7, G7sus4, G13, G7alt): a minor seventh without a minor third. */
export function isDominant(tones: ChordTones): boolean {
	return tones.intervals.includes(10) && !tones.intervals.includes(3);
}
