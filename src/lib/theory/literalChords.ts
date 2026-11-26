import { noteNameToSemitone, spellNote, type Accidental } from './pitchClasses';
import { QUALITY_NOTATION, splitQuality, type Chord } from './chords';

const CHORD_SYMBOL_PATTERN = /^([A-G](?:#|b)?)(.*)$/;

/** A bass note after a final slash: the E in C/E. A slash followed by anything else (C6/9) is part of the chord. */
const BASS_NOTE_PATTERN = /^(.*)\/([A-G](?:#|b)?)$/;

/** Parses a literal chord symbol (e.g. "C", "Am", "C-7", "G7sus4", "Bdim7", "F#m7b5", "Fmaj7/G"). */
export function parseChordSymbol(text: string): Chord {
	let body = text.trim();
	let bassSemitone: number | undefined;
	const bassMatch = BASS_NOTE_PATTERN.exec(body);
	if (bassMatch) {
		body = bassMatch[1];
		bassSemitone = noteNameToSemitone(bassMatch[2]);
	}

	const match = CHORD_SYMBOL_PATTERN.exec(body);
	if (!match) {
		throw new Error(`"${text}" is not a recognizable chord symbol`);
	}
	const [, rootName, suffix] = match;
	const { quality, extension } = splitQuality(suffix);
	const chord: Chord = { rootSemitone: noteNameToSemitone(rootName), quality: quality ?? 'major', extension };
	return bassSemitone === undefined ? chord : { ...chord, bassSemitone };
}

/** Writes a chord as a literal symbol, spelling notes by the accidental preference. */
export function formatChordSymbol(chord: Chord, accidentalPref: Accidental): string {
	const bass = chord.bassSemitone === undefined ? '' : '/' + spellNote(chord.bassSemitone, accidentalPref);
	return (
		spellNote(chord.rootSemitone, accidentalPref) +
		QUALITY_NOTATION[chord.quality].literal +
		chord.extension +
		bass
	);
}
