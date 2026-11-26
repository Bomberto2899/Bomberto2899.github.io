import { describe, expect, it } from 'vitest';
import { chordDegrees, chordSymbolToRoman, romanToChordSymbol, typesetChord } from './chordNotation';

describe('secondary chords (numeral/numeral)', () => {
	it.each([
		['V/V', 'C', 'D'],
		['ii/V', 'C', 'Am'],
		['V7/ii', 'C', 'A7'],
		['V/vi', 'C', 'E'], // vi tonicises A minor; its V is borrowed major
		['vii°7/V', 'C', 'Gbdim7'], // spelled by the flat preference, like every note
		['iv/IV', 'C', 'Bbm'],
		['V/V/V', 'C', 'A'],
		['V7/bVII', 'C', 'F7'],
		['V/V', 'G', 'A']
	])('%s in %s is %s', (roman, key, literal) => {
		expect(romanToChordSymbol(roman, key, 'flat')).toBe(literal);
	});
});

describe('bass degrees (numeral/degree)', () => {
	it.each([
		['IVmaj7/5', 'C', 'flat', 'Fmaj7/G'],
		['V7#5/b2', 'C', 'flat', 'G7#5/Db'],
		['V7#5/b2', 'C', 'sharp', 'G7#5/C#'],
		['I/3', 'C', 'flat', 'C/E'],
		['i/b3', 'C', 'flat', 'Cm/Eb'],
		['ii/V/4', 'C', 'flat', 'Am/F'] // bass degree is of the song's key, not the tonicised one
	])('%s in %s (%s) is %s', (roman, key, pref, literal) => {
		expect(romanToChordSymbol(roman, key, pref as 'flat' | 'sharp')).toBe(literal);
	});

	it('a slash followed by a non-degree stays in the extension (I6/9)', () => {
		expect(romanToChordSymbol('I6/9', 'C', 'flat')).toBe('C6/9');
	});

	it('literal slash chords convert to bass degrees', () => {
		expect(chordSymbolToRoman('Fmaj7/G', 'C', 'flat')).toBe('IVmaj7/5');
		expect(chordSymbolToRoman('G7#5/Db', 'C', 'flat')).toBe('V7#5/b2');
		expect(chordSymbolToRoman('C6/9', 'C', 'flat')).toBe('I6/9');
	});
});

describe('+ and - as major and minor', () => {
	it.each([
		['IV-', 'Fm'],
		['ii+', 'D'],
		['ii-7', 'Dm7'],
		['V+7', 'G7'],
		['ii-/V', 'Am'],
		['V/ii+', 'A'] // ii+ tonicises D major
	])('roman %s in C is %s', (roman, literal) => {
		expect(romanToChordSymbol(roman, 'C', 'flat')).toBe(literal);
	});

	it.each([
		['C-7', 'i7'],
		['D-', 'ii'],
		['A+', 'VI'],
		['D-7b5', 'iiø']
	])('literal %s in C is %s', (literal, roman) => {
		expect(chordSymbolToRoman(literal, 'C', 'flat')).toBe(roman);
	});

	it('augmented is written aug in both notations', () => {
		expect(romanToChordSymbol('Vaug', 'C', 'flat')).toBe('Gaug');
		expect(chordSymbolToRoman('Gaug', 'C', 'flat')).toBe('Vaug');
	});

	it('a key can be written with - for minor', () => {
		expect(romanToChordSymbol('V', 'A-', 'flat')).toBe('E');
		expect(romanToChordSymbol('iv', 'A-', 'flat')).toBe('Dm');
	});

	it('maj stays an extension, so a minor-major seventh keeps its quality', () => {
		expect(romanToChordSymbol('imaj7', 'C', 'flat')).toBe('Cmmaj7');
		expect(chordSymbolToRoman('Cmmaj7', 'C', 'flat')).toBe('imaj7');
	});
});

describe('typesetChord', () => {
	it('shows flats as ♭ and maj as Δ', () => {
		expect(typesetChord('Bbmaj7/Db')).toBe('B♭Δ7/D♭');
		expect(typesetChord('bVIImaj7/b2')).toBe('♭VIIΔ7/♭2');
		expect(typesetChord('G7#5')).toBe('G7#5');
	});
});

describe('chordDegrees', () => {
	it.each([
		['G7', false, { root: 5, bass: undefined }],
		['Am', false, { root: 6, bass: undefined }],
		['V', true, { root: 5, bass: undefined }],
		['bVII', true, { root: 7, bass: undefined }],
		['V/V', true, { root: 2, bass: undefined }],
		['Fmaj7/G', false, { root: 4, bass: 5 }],
		['V7#5/b2', true, { root: 5, bass: 2 }],
		['C6/9', false, { root: 1, bass: undefined }]
	])('%s in C', (text, isRoman, degrees) => {
		expect(chordDegrees(text, isRoman, 'C', 'flat')).toEqual(degrees);
	});
});
