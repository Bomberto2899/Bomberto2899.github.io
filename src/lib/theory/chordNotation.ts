import type { Accidental } from './pitchClasses';
import { parseKey } from './keyParsing';
import { formatChordSymbol, parseChordSymbol } from './literalChords';
import { formatRomanNumeral, parseRomanNumeral } from './romanNumerals';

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
	const tonality = parseKey(key);
	const chord = fromRoman ? parseRomanNumeral(text, tonality) : parseChordSymbol(text);
	return toRoman ? formatRomanNumeral(chord, tonality, accidentalPref) : formatChordSymbol(chord, accidentalPref);
}

export function romanToChordSymbol(text: string, key: string, accidentalPref: Accidental): string {
	return convertChord(text, true, false, key, accidentalPref);
}

export function chordSymbolToRoman(text: string, key: string, accidentalPref: Accidental): string {
	return convertChord(text, false, true, key, accidentalPref);
}
