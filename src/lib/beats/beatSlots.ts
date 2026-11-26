/** Where a token may sit in its bar, as fractions of the bar's width (0 = start, 1 = end). */
export interface BeatSlot {
	start: number;
	end: number;
}

/**
 * The slot each positioned token owns: from its position to the next token's position, but no
 * further than the end of its own beat. A lone chord on beat 2 owns all of beat 2; two chords
 * sharing beat 4 own half of it each. `positions` are 1-based beats, sorted ascending.
 */
export function beatSlots(positions: number[], beatsPerBar: number): BeatSlot[] {
	return positions.map((position, i) => {
		const next = positions[i + 1] ?? Infinity;
		const end = Math.min(next, Math.floor(position) + 1, beatsPerBar + 1);
		return { start: (position - 1) / beatsPerBar, end: (end - 1) / beatsPerBar };
	});
}
