import type { Accidental } from './pitchClasses';
import {
	ACCIDENTAL_OFFSET,
	QUALITY_NOTATION,
	degreeOfSemitone,
	semitoneOfDegree,
	splitQuality,
	tonalityOfChord,
	type Chord,
	type Tonality
} from './chords';

// Longest tokens first so e.g. "III" isn't matched as "I" followed by leftover "II".
const ROMAN_NUMERAL_PATTERN = /^(b|#)?(vii|VII|iii|III|vi|VI|iv|IV|ii|II|v|V|i|I)(.*)$/;

/** A bass note written as a scale degree of the song's key: the 5 in IV/5, the b2 in V7/b2. */
const BASS_DEGREE_PATTERN = /^(b|#)?([1-7])$/;

const ROMAN_CORE_BY_DEGREE = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

/** Parses one numeral with no slashes (e.g. "V7", "bVII", "ii-7", "vii°") in a tonality. */
function parseSingleNumeral(text: string, tonality: Tonality): Chord {
	const match = ROMAN_NUMERAL_PATTERN.exec(text);
	if (!match) {
		throw new Error(`"${text}" is not a recognizable roman numeral chord`);
	}
	const [, accidental, core, suffix] = match;
	const degree = ROMAN_CORE_BY_DEGREE.indexOf(core.toUpperCase()) + 1;
	const isLowercase = core === core.toLowerCase();
	const { quality, extension } = splitQuality(suffix);
	return {
		rootSemitone: semitoneOfDegree(tonality, degree, ACCIDENTAL_OFFSET[accidental ?? '']),
		quality: quality ?? (isLowercase ? 'minor' : 'major'),
		extension
	};
}

/**
 * Parses a roman-numeral chord relative to a key. Supports
 * - secondary chords: ii/V is the ii of the key whose tonic is V; they chain (V/V/V);
 * - bass degrees of the key after a final slash: IVmaj7/5, V7#5/b2.
 */
export function parseRomanNumeral(text: string, key: Tonality): Chord {
	const segments = text.trim().split('/');

	let bassSemitone: number | undefined;
	const bassMatch = segments.length > 1 ? BASS_DEGREE_PATTERN.exec(segments[segments.length - 1]) : null;
	if (bassMatch) {
		segments.pop();
		bassSemitone = semitoneOfDegree(key, Number(bassMatch[2]), ACCIDENTAL_OFFSET[bassMatch[1] ?? '']);
	}

	// Trailing numerals are the tonicised keys, innermost last. Anything before them is the
	// chord itself, which may contain a slash of its own (I6/9).
	let chordEnd = segments.length;
	while (chordEnd > 1 && ROMAN_NUMERAL_PATTERN.test(segments[chordEnd - 1])) chordEnd--;

	let tonality = key;
	for (let i = segments.length - 1; i >= chordEnd; i--) {
		tonality = tonalityOfChord(parseSingleNumeral(segments[i], tonality));
	}

	const chord = parseSingleNumeral(segments.slice(0, chordEnd).join('/'), tonality);
	return bassSemitone === undefined ? chord : { ...chord, bassSemitone };
}

/** Writes a chord as a roman numeral relative to a key, with any bass as a scale degree (IV/5). */
export function formatRomanNumeral(chord: Chord, key: Tonality, accidentalPref: Accidental): string {
	const { degree, accidental } = degreeOfSemitone(key, chord.rootSemitone, accidentalPref);
	const notation = QUALITY_NOTATION[chord.quality];
	const core = ROMAN_CORE_BY_DEGREE[degree - 1];

	let bass = '';
	if (chord.bassSemitone !== undefined) {
		const bassDegree = degreeOfSemitone(key, chord.bassSemitone, accidentalPref);
		bass = `/${bassDegree.accidental}${bassDegree.degree}`;
	}

	return (
		accidental + (notation.minor ? core.toLowerCase() : core) + notation.roman + chord.extension + bass
	);
}
