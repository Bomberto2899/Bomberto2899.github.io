import { SCALE_TABLES } from './scales';
import { semitoneOfDegree, type Chord, type ChordQuality, type Tonality } from './chords';

/** Semitones from a scale degree up `steps` scale steps (2 = a third, 4 = a fifth, 6 = a seventh). */
function scaleInterval(tonality: Tonality, degree: number, steps: number): number {
	const scale = SCALE_TABLES[tonality.mode];
	const from = scale[degree - 1];
	const to = scale[(degree - 1 + steps) % 7];
	return (((to - from) % 12) + 12) % 12;
}

const TRIAD_QUALITY: Record<string, ChordQuality> = {
	'4,7': 'major',
	'3,7': 'minor',
	'3,6': 'dim',
	'4,8': 'aug'
};

/** Triad quality plus the seventh's interval → how the seventh chord is written. */
const SEVENTH_CHORD: Record<string, { quality: ChordQuality; extension: string }> = {
	'major,11': { quality: 'major', extension: 'maj7' },
	'major,10': { quality: 'major', extension: '7' },
	'minor,10': { quality: 'minor', extension: '7' },
	'minor,11': { quality: 'minor', extension: 'maj7' },
	'dim,10': { quality: 'half-dim', extension: '' },
	'dim,9': { quality: 'dim', extension: '7' },
	'aug,11': { quality: 'aug', extension: 'maj7' }
};

/** The triad built on a scale degree from the key's own notes (ii in C is Dm). */
export function diatonicTriad(tonality: Tonality, degree: number): Chord {
	const shape = `${scaleInterval(tonality, degree, 2)},${scaleInterval(tonality, degree, 4)}`;
	return {
		rootSemitone: semitoneOfDegree(tonality, degree, 0),
		quality: TRIAD_QUALITY[shape],
		extension: ''
	};
}

/** The seventh chord built on a scale degree from the key's own notes (V in C is G7, vii is Bm7b5). */
export function diatonicSeventh(tonality: Tonality, degree: number): Chord {
	const triad = diatonicTriad(tonality, degree);
	return { ...triad, ...SEVENTH_CHORD[`${triad.quality},${scaleInterval(tonality, degree, 6)}`] };
}

/** The diatonic seventh with the key's own ninth on top (G9 and Dm9 in C, but Em7b9). */
function diatonicNinth(tonality: Tonality, degree: number): Chord {
	const seventh = diatonicSeventh(tonality, degree);
	if (seventh.quality === 'dim' || seventh.quality === 'half-dim') return seventh;
	const ninth = scaleInterval(tonality, degree, 1) === 2 ? seventh.extension.replace(/7$/, '9') : seventh.extension + 'b9';
	return { ...seventh, extension: ninth };
}

/** Colour tones offered for each diatonic chord in the palette. */
export const COLOUR_TONES: { id: string; label: string; build: (tonality: Tonality, degree: number) => Chord }[] = [
	{ id: 'triad', label: 'Triad', build: diatonicTriad },
	{ id: '7', label: '7th', build: diatonicSeventh },
	{ id: '9', label: '9th', build: diatonicNinth },
	{ id: '6', label: '6', build: (t, d) => ({ ...diatonicTriad(t, d), extension: '6' }) },
	{ id: 'sus2', label: 'sus2', build: (t, d) => ({ ...diatonicTriad(t, d), quality: 'major', extension: 'sus2' }) },
	{ id: 'sus4', label: 'sus4', build: (t, d) => ({ ...diatonicTriad(t, d), quality: 'major', extension: 'sus4' }) },
	{ id: 'add9', label: 'add9', build: (t, d) => ({ ...diatonicTriad(t, d), extension: 'add9' }) }
];
