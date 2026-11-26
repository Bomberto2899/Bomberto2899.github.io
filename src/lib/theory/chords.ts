import type { Accidental } from './pitchClasses';
import type { Mode } from './scales';
import { SCALE_TABLES } from './scales';

export type ChordQuality = 'major' | 'minor' | 'dim' | 'half-dim' | 'aug';

/**
 * A chord resolved to absolute pitch classes, independent of whether it was written as a
 * literal symbol or a roman numeral. Both notations parse into this and format from it.
 */
export interface Chord {
	rootSemitone: number;
	quality: ChordQuality;
	/** Everything after the quality, e.g. "7", "maj7", "7#5", "sus4". */
	extension: string;
	/** Set for slash chords (C/E, IV/5). */
	bassSemitone?: number;
}

/** A tonic plus mode: the song's key, or a key tonicised by a secondary chord like V/V. */
export interface Tonality {
	tonicSemitone: number;
	mode: Mode;
}

interface QualityNotation {
	/** Suffix written after the root in literal symbols. */
	literal: string;
	/** Suffix written after the numeral in roman notation. */
	roman: string;
	/** Has a minor third: written lowercase in roman numerals and tonicises a minor key. */
	minor: boolean;
}

export const QUALITY_NOTATION: Record<ChordQuality, QualityNotation> = {
	major: { literal: '', roman: '', minor: false },
	minor: { literal: 'm', roman: '', minor: true },
	dim: { literal: 'dim', roman: '°', minor: true },
	'half-dim': { literal: 'm7b5', roman: 'ø', minor: true },
	aug: { literal: 'aug', roman: 'aug', minor: false }
};

/** Semitones above the root that each quality sounds before any extension is applied. */
export const QUALITY_INTERVALS: Record<ChordQuality, number[]> = {
	major: [0, 4, 7],
	minor: [0, 3, 7],
	dim: [0, 3, 6],
	'half-dim': [0, 3, 6, 10],
	aug: [0, 4, 8]
};

/**
 * Quality markers accepted right after the root (literal) or numeral (roman), longest first.
 * `+` and `-` mean major and minor. `maj` is not a quality marker: it stays in the extension
 * (Cmaj7, imaj7), so quality is null and the notation's default applies.
 */
const QUALITY_MARKERS: { marker: string; quality: ChordQuality | null; keepInExtension?: boolean }[] = [
	{ marker: 'm7b5', quality: 'half-dim' },
	{ marker: '-7b5', quality: 'half-dim' },
	{ marker: 'ø7', quality: 'half-dim' },
	{ marker: 'ø', quality: 'half-dim' },
	{ marker: 'dim', quality: 'dim' },
	{ marker: '°', quality: 'dim' },
	{ marker: 'aug', quality: 'aug' },
	{ marker: 'maj', quality: null, keepInExtension: true },
	{ marker: 'm', quality: 'minor' },
	{ marker: '-', quality: 'minor' },
	{ marker: '+', quality: 'major' }
];

/** Splits the text after a chord's root into an explicit quality (null if none) and the extension. */
export function splitQuality(suffix: string): { quality: ChordQuality | null; extension: string } {
	for (const { marker, quality, keepInExtension } of QUALITY_MARKERS) {
		if (suffix.startsWith(marker)) {
			return { quality, extension: keepInExtension ? suffix : suffix.slice(marker.length) };
		}
	}
	return { quality: null, extension: suffix };
}

export const ACCIDENTAL_OFFSET: Record<string, number> = { '#': 1, b: -1, '': 0 };

/** Pitch class of a scale degree (1-7) of a tonality, raised or lowered by `offset` semitones. */
export function semitoneOfDegree(tonality: Tonality, degree: number, offset: number): number {
	const semitone = tonality.tonicSemitone + SCALE_TABLES[tonality.mode][degree - 1] + offset;
	return ((semitone % 12) + 12) % 12;
}

/**
 * Finds the scale degree (1-7) of a tonality closest to a pitch class, plus the accidental
 * needed to reach it exactly ('' when it's diatonic).
 */
export function degreeOfSemitone(
	tonality: Tonality,
	semitone: number,
	accidentalPref: Accidental
): { degree: number; accidental: '' | 'b' | '#' } {
	const interval = (((semitone - tonality.tonicSemitone) % 12) + 12) % 12;
	const candidates: { degree: number; accidental: '' | 'b' | '#' }[] = [];

	SCALE_TABLES[tonality.mode].forEach((degreeSemitone, i) => {
		const raw = (((interval - degreeSemitone) % 12) + 12) % 12;
		if (raw === 0) candidates.push({ degree: i + 1, accidental: '' });
		else if (raw === 1) candidates.push({ degree: i + 1, accidental: '#' });
		else if (raw === 11) candidates.push({ degree: i + 1, accidental: 'b' });
	});

	const exact = candidates.find((c) => c.accidental === '');
	if (exact) return exact;

	const preferred = candidates.find((c) => c.accidental === (accidentalPref === 'flat' ? 'b' : '#'));
	return preferred ?? candidates[0];
}

/** The key a chord tonicises when it's the target of a secondary chord (the V in ii/V). */
export function tonalityOfChord(chord: Chord): Tonality {
	return {
		tonicSemitone: chord.rootSemitone,
		mode: QUALITY_NOTATION[chord.quality].minor ? 'minor' : 'major'
	};
}
