import type { PositionedItem } from '../model/types';

interface Beatable {
	beat?: number;
}

function clampBeat(beat: number, beatsPerBar: number): number {
	const clamped = Math.min(Math.max(Math.round(beat), 1), beatsPerBar);
	if (clamped !== beat) {
		console.warn(`beat="${beat}" is out of range for a ${beatsPerBar}-beat bar; clamped to ${clamped}`);
	}
	return clamped;
}

/**
 * Assigns 1-based (possibly fractional) beat positions to a document-ordered list of
 * chords or lyrics within a single bar.
 *
 * Items with an explicit `beat` anchor that beat; several on the same beat subdivide it evenly.
 * Each run of unmarked items goes between the anchors around it in the document, so order is
 * kept: an unmarked item written after `beat="2"` lands after beat 2. Within that range a run
 * takes the beats no anchor claims (floor-based even distribution). If there are fewer free beats
 * than items, the run is spread fractionally over the range; if the range is empty, the run
 * shares the beat of the anchor before it (or after it, if it comes first).
 */
export function assignBeatPositions<T extends Beatable>(
	items: T[],
	beatsPerBar: number
): PositionedItem<T>[] {
	const beats = items.map((item) => (item.beat === undefined ? null : clampBeat(item.beat, beatsPerBar)));
	const claimedBeats = new Set(beats.filter((b) => b !== null));

	const result: PositionedItem<T>[] = [];
	/** Items sharing each anchored beat, in document order. */
	const groups = new Map<number, T[]>();
	const addToGroup = (beat: number, groupItems: T[], atStart = false) => {
		const group = groups.get(beat) ?? [];
		groups.set(beat, atStart ? [...groupItems, ...group] : [...group, ...groupItems]);
	};

	function placeRun(run: T[], previousAnchor: number | null, nextAnchor: number | null) {
		if (run.length === 0) return;
		const start = previousAnchor === null ? 1 : previousAnchor + 1;
		const end = nextAnchor === null ? beatsPerBar + 1 : nextAnchor; // exclusive
		const free: number[] = [];
		for (let b = start; b < end; b++) if (!claimedBeats.has(b)) free.push(b);

		if (free.length >= run.length) {
			run.forEach((item, i) => {
				result.push({ item, position: free[Math.floor((i * free.length) / run.length)] });
			});
		} else if (end > start) {
			run.forEach((item, i) => {
				result.push({ item, position: start + (i * (end - start)) / run.length });
			});
		} else if (previousAnchor !== null) {
			addToGroup(previousAnchor, run);
		} else {
			addToGroup(nextAnchor!, run, true);
		}
	}

	let run: T[] = [];
	let previousAnchor: number | null = null;
	items.forEach((item, i) => {
		const beat = beats[i];
		if (beat === null) {
			run.push(item);
			return;
		}
		placeRun(run, previousAnchor, beat);
		run = [];
		addToGroup(beat, [item]);
		previousAnchor = beat;
	});
	placeRun(run, previousAnchor, null);

	for (const [beat, group] of groups) {
		group.forEach((item, j) => result.push({ item, position: beat + j / group.length }));
	}

	return result.sort((a, b) => a.position - b.position);
}
