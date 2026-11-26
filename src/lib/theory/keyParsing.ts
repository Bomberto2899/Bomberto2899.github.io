import { parseChordSymbol } from './literalChords';
import { tonalityOfChord, type Tonality } from './chords';

/**
 * Parses a key like "C", "Am", "F#m", "Bb-". It's read as the tonic chord, so quality follows
 * chord-symbol rules: "m" or "-" marks minor.
 */
export function parseKey(raw: string): Tonality {
	return tonalityOfChord(parseChordSymbol(raw));
}
