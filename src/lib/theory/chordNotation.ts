import type { Accidental } from './pitchClasses';
import { parseKey } from './keyParsing';
import { formatChordSymbol, parseChordSymbol } from './literalChords';
import { formatRomanNumeral, parseRomanNumeral } from './romanNumerals';
import { degreeOfSemitone, type Chord, type Tonality } from './chords';

/** Parses chord text in either notation into the shared Chord model, plus the key it's relative to. */
export function resolveChord(text: string, isRoman: boolean, key: string): { chord: Chord; tonality: Tonality } {
	const tonality = parseKey(key);
	return { chord: isRoman ? parseRomanNumeral(text, tonality) : parseChordSymbol(text), tonality };
}

/**
 * Rewrites a chord from one notation to the other via the shared Chord model. Returns the
 * text unchanged when it's already in the wanted notation. Throws on text it can't parse.
 */
export function convertChord(
	text: string,
	fromRoman: boolean,
	toRoman: boolean,
	key: string,
	accidentalPref: Accidental
): string {
	if (fromRoman === toRoman) return text;
	const { chord, tonality } = resolveChord(text, fromRoman, key);
	return toRoman ? formatRomanNumeral(chord, tonality, accidentalPref) : formatChordSymbol(chord, accidentalPref);
}

/**
 * The scale degrees (1-7) of the chord's root and slash bass (if any) in the key, the same degrees
 * its roman numeral shows (bVII and vii° are both 7; V/V is D in C, so 2). Throws on text it can't parse.
 */
export function chordDegrees(
	text: string,
	isRoman: boolean,
	key: string,
	accidentalPref: Accidental
): { root: number; bass?: number } {
	const { chord, tonality } = resolveChord(text, isRoman, key);
	const degreeOf = (semitone: number) => degreeOfSemitone(tonality, semitone, accidentalPref).degree;
	return {
		root: degreeOf(chord.rootSemitone),
		bass: chord.bassSemitone === undefined ? undefined : degreeOf(chord.bassSemitone)
	};
}

export function romanToChordSymbol(text: string, key: string, accidentalPref: Accidental): string {
	return convertChord(text, true, false, key, accidentalPref);
}

export function chordSymbolToRoman(text: string, key: string, accidentalPref: Accidental): string {
	return convertChord(text, false, true, key, accidentalPref);
}

/**
 * Display-only typography: "b" becomes ♭ and "maj" becomes Δ. Chord text never uses a lowercase
 * b for anything but a flat (note names are uppercase), so this is safe on both notations.
 */
export function typesetChord(text: string): string {
	return text.replaceAll('maj', 'Δ').replaceAll('b', '♭');
}
