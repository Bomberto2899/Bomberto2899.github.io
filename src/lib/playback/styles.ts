export type Instrument = 'piano' | 'bass' | 'kick' | 'snare' | 'hihat' | 'ride';
export const DRUMS: Instrument[] = ['kick', 'snare', 'hihat', 'ride'];

export interface Hit {
	/** Beats from the start of the cycle. */
	at: number;
	/** Beats; when left out the note lasts until the next hit. */
	length?: number;
	velocity?: number;
}

/** A rhythm that repeats every `cycle` beats from the start of each bar. */
export interface Pattern {
	cycle: number;
	hits: Hit[];
}

/** How the bass picks a note: chord tones, or a semitone step into the next chord's bass. */
export type BassStep = 'root' | 'third' | 'fifth' | 'approach';

export interface Style {
	label: string;
	/** 0 plays offbeat eighths straight, 1 plays them as triplets (2:1). */
	swing: number;
	/** Chord hits; chord changes are always played even where the pattern has no hit. */
	comp: Pattern;
	/** Bass hits; the first in each chord plays its bass note, later ones walk through `fill`. */
	bass: Pattern & { fill: BassStep[]; approach: boolean };
	drums: Partial<Record<Instrument, Pattern>>;
}

export type StyleName = 'straight' | 'swing';

export const STYLES: Record<StyleName, Style> = {
	straight: {
		label: 'Straight',
		swing: 0,
		comp: { cycle: 1, hits: [{ at: 0, length: 0.9, velocity: 0.55 }] },
		bass: { cycle: 2, hits: [{ at: 0, velocity: 0.8 }], fill: ['fifth'], approach: false },
		drums: {
			kick: { cycle: 2, hits: [{ at: 0, velocity: 0.9 }] },
			snare: { cycle: 2, hits: [{ at: 1, velocity: 0.6 }] },
			hihat: {
				cycle: 1,
				hits: [
					{ at: 0, velocity: 0.5 },
					{ at: 0.5, velocity: 0.3 }
				]
			}
		}
	},
	swing: {
		label: 'Swing',
		swing: 0.8,
		// Charleston: on the beat, then the "and" of the next beat.
		comp: {
			cycle: 2,
			hits: [
				{ at: 0, length: 0.6, velocity: 0.55 },
				{ at: 1.5, length: 0.4, velocity: 0.5 }
			]
		},
		bass: { cycle: 1, hits: [{ at: 0, velocity: 0.75 }], fill: ['third', 'fifth'], approach: true },
		drums: {
			// "Ding, ding-a ding": the ride on every beat plus the skip note before 2 and 4.
			ride: {
				cycle: 2,
				hits: [
					{ at: 0, velocity: 0.5 },
					{ at: 1, velocity: 0.6 },
					{ at: 1.5, velocity: 0.35 }
				]
			},
			hihat: { cycle: 2, hits: [{ at: 1, velocity: 0.45 }] },
			// Feathered kick, felt more than heard.
			kick: { cycle: 1, hits: [{ at: 0, velocity: 0.25 }] }
		}
	}
};
