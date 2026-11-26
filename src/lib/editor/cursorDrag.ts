import type { CursorPosition } from '../playback/cursor.svelte';

/** Distance from the window's top or bottom edge, in px, where dragging scrolls the page. */
const SCROLL_EDGE = 48;
const SCROLL_STEP = 14;

/**
 * The bar and beat under a point, read from bar tracks marked with `data-cursor-bar` and
 * `data-cursor-beats`. Snaps to the beat the point is in.
 */
function positionAt(x: number, y: number): CursorPosition | null {
	const track = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-cursor-bar]');
	if (!track) return null;
	const beats = Number(track.dataset.cursorBeats);
	const rect = track.getBoundingClientRect();
	const beat = Math.floor(((x - rect.left) / rect.width) * beats) + 1;
	return { barId: track.dataset.cursorBar!, beat: Math.min(Math.max(beat, 1), beats) };
}

/**
 * Drags the playback cursor from a pointerdown on its handle. Listens on the window, since the
 * handle moves to another bar's component (and is recreated) as it's dragged. Calls `onMove` for
 * each new position and `onDrop` once at the end. Swallows the click that follows, so letting go
 * over a bar doesn't open its editor.
 */
export function startCursorDrag(
	event: PointerEvent,
	onMove: (position: CursorPosition) => void,
	onDrop: (position: CursorPosition) => void
) {
	if (event.button !== 0) return;
	event.preventDefault();
	event.stopPropagation();
	let last: CursorPosition | null = null;
	document.documentElement.classList.add('dragging-cursor');

	const move = (e: PointerEvent) => {
		if (e.clientY < SCROLL_EDGE) window.scrollBy(0, -SCROLL_STEP);
		else if (e.clientY > window.innerHeight - SCROLL_EDGE) window.scrollBy(0, SCROLL_STEP);
		const position = positionAt(e.clientX, e.clientY);
		if (position && (position.barId !== last?.barId || position.beat !== last.beat)) {
			last = position;
			onMove(position);
		}
	};
	const swallowClick = (e: MouseEvent) => e.stopPropagation();
	const up = () => {
		window.removeEventListener('pointermove', move);
		window.removeEventListener('pointerup', up);
		window.removeEventListener('pointercancel', up);
		document.documentElement.classList.remove('dragging-cursor');
		window.addEventListener('click', swallowClick, { capture: true, once: true });
		// If no click follows (released outside any element that gets one), stop waiting for it.
		setTimeout(() => window.removeEventListener('click', swallowClick, { capture: true }), 0);
		if (last) onDrop(last);
	};
	window.addEventListener('pointermove', move);
	window.addEventListener('pointerup', up);
	window.addEventListener('pointercancel', up);
}
