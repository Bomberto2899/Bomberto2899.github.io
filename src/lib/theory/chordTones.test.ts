import { describe, expect, it } from 'vitest';
import { chordTones } from './chordTones';
import { resolveChord } from './chordNotation';

const tones = (text: string, roman = false) => chordTones(resolveChord(text, roman, 'C').chord);

describe('chordTones', () => {
	it.each([
		['C', [0, 4, 7]],
		['Am', [0, 3, 7]],
		['Cmaj7', [0, 4, 7, 11]],
		['C-7', [0, 3, 7, 10]],
		['G7sus4', [0, 5, 7, 10]],
		['F#m7b5', [0, 3, 6, 10]],
		['Bdim7', [0, 3, 6, 9]],
		['Caug', [0, 4, 8]],
		['C7#5', [0, 4, 8, 10]],
		['C13', [0, 4, 7, 10, 14, 21]],
		['C7b9', [0, 4, 7, 10, 13]],
		['C6/9', [0, 4, 7, 9, 14]],
		['Cmmaj7', [0, 3, 7, 11]],
		['C7alt', [0, 4, 10, 13, 15, 20]]
	])('%s sounds %j', (text, intervals) => {
		expect(tones(text).intervals).toEqual(intervals);
	});

	it('puts the slash note in the bass', () => {
		expect(tones('C/E')).toEqual({ root: 0, bass: 4, intervals: [0, 4, 7] });
	});

	it('resolves roman numerals, including secondary chords', () => {
		expect(tones('V7/V', true)).toEqual({ root: 2, bass: 2, intervals: [0, 4, 7, 10] });
	});

	it('falls back to the triad on unknown extension text', () => {
		expect(tones('C(xyz)').intervals).toEqual([0, 4, 7]);
	});
});
