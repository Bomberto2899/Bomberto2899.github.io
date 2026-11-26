import { describe, expect, it } from 'vitest';
import { parseKey } from './keyParsing';
import { formatChordSymbol } from './literalChords';
import { formatRomanNumeral } from './romanNumerals';
import { COLOUR_TONES } from './diatonic';

function palette(key: string, toneId: string, roman: boolean) {
	const tonality = parseKey(key);
	const tone = COLOUR_TONES.find((t) => t.id === toneId)!;
	return [1, 2, 3, 4, 5, 6, 7].map((degree) => {
		const chord = tone.build(tonality, degree);
		return roman ? formatRomanNumeral(chord, tonality, 'flat') : formatChordSymbol(chord, 'flat');
	});
}

describe('diatonic palette chords', () => {
	it('builds the triads of C major', () => {
		expect(palette('C', 'triad', false)).toEqual(['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim']);
		expect(palette('C', 'triad', true)).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
	});

	it('builds the triads of A minor', () => {
		expect(palette('Am', 'triad', true)).toEqual(['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII']);
	});

	it('builds the diatonic sevenths of C major', () => {
		expect(palette('C', '7', false)).toEqual(['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7b5']);
		expect(palette('C', '7', true)).toEqual(['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'viiø']);
	});

	it('builds the diatonic ninths of C major, flattening where the key does', () => {
		expect(palette('C', '9', false)).toEqual(['Cmaj9', 'Dm9', 'Em7b9', 'Fmaj9', 'G9', 'Am9', 'Bm7b5']);
	});

	it('sus chords are written as major', () => {
		expect(palette('C', 'sus4', true)[1]).toBe('IIsus4');
	});
});
