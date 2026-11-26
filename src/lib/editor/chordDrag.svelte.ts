import type { ChordEvent } from '../model/types';

/**
 * A chord being dragged: from the palette (no sourceId) or from a bar (sourceId is the chord
 * being moved).
 */
export type DraggedChord = Pick<ChordEvent, 'text' | 'romanNumerals'> & { sourceId?: string };

const CHORD_DRAG_TYPE = 'application/x-leadsheet-chord';

let dragging = $state(false);

/** Whether a chord is being dragged right now, so drop targets that only exist meanwhile can show. */
export const chordDragActive = {
	get current() {
		return dragging;
	}
};

function endChordDrag() {
	dragging = false;
	window.removeEventListener('dragend', endChordDrag, true);
	window.removeEventListener('drop', endChordDrag, true);
}

export function startChordDrag(event: DragEvent, chord: DraggedChord) {
	if (!event.dataTransfer) return;
	event.dataTransfer.setData(CHORD_DRAG_TYPE, JSON.stringify(chord));
	event.dataTransfer.setData('text/plain', chord.text);
	event.dataTransfer.effectAllowed = chord.sourceId ? 'copyMove' : 'copy';
	dragging = true;
	// A chord moved out of a bar leaves the page before its dragend fires, so a drop ends it too.
	window.addEventListener('dragend', endChordDrag, true);
	window.addEventListener('drop', endChordDrag, true);
}

/** True while a chord is being dragged over (data itself is only readable on drop). */
export function isChordDrag(event: DragEvent): boolean {
	return event.dataTransfer?.types.includes(CHORD_DRAG_TYPE) ?? false;
}

export function readChordDrag(event: DragEvent): DraggedChord | null {
	const raw = event.dataTransfer?.getData(CHORD_DRAG_TYPE);
	return raw ? (JSON.parse(raw) as DraggedChord) : null;
}

/** Holding Ctrl (or ⌘/Alt) while dropping a chord from a bar copies it instead of moving it. */
export function isCopyDrop(event: DragEvent): boolean {
	return event.ctrlKey || event.metaKey || event.altKey;
}
