const SECTION_DRAG_TYPE = 'application/x-leadsheet-section';

/** Where a dragged section would land: before or after another section. */
export interface SectionDropTarget {
	sectionId: string;
	after: boolean;
}

let draggedId = $state<string | null>(null);
let target = $state<SectionDropTarget | null>(null);

/** The section being dragged and where it would drop, for highlighting while dragging. */
export const sectionDrag = {
	get draggedId() {
		return draggedId;
	},
	get target() {
		return target;
	}
};

function endSectionDrag() {
	draggedId = null;
	target = null;
	window.removeEventListener('dragend', endSectionDrag, true);
	window.removeEventListener('drop', endSectionDrag, true);
}

/** Starts dragging a section, showing the whole section (`preview`) under the pointer. */
export function startSectionDrag(event: DragEvent, sectionId: string, preview?: HTMLElement) {
	if (!event.dataTransfer) return;
	event.dataTransfer.setData(SECTION_DRAG_TYPE, sectionId);
	event.dataTransfer.effectAllowed = 'move';
	if (preview) event.dataTransfer.setDragImage(preview, 16, 12);
	draggedId = sectionId;
	window.addEventListener('dragend', endSectionDrag, true);
	window.addEventListener('drop', endSectionDrag, true);
}

/** True while a section is being dragged over (data itself is only readable on drop). */
export function isSectionDrag(event: DragEvent): boolean {
	return event.dataTransfer?.types.includes(SECTION_DRAG_TYPE) ?? false;
}

/** Where a section dragged over `sectionId` lands: after it when the pointer is in its lower half. */
function dropTargetAt(event: DragEvent, sectionId: string, element: HTMLElement): SectionDropTarget {
	const rect = element.getBoundingClientRect();
	return { sectionId, after: event.clientY > rect.top + rect.height / 2 };
}

/** Marks the drop position over `sectionId`, for the drop line. */
export function updateSectionDropTarget(event: DragEvent, sectionId: string, element: HTMLElement) {
	const next = dropTargetAt(event, sectionId, element);
	if (target?.sectionId !== next.sectionId || target.after !== next.after) target = next;
}

/**
 * The dropped section and where it lands. Worked out from the drop event itself, because the
 * window's drop listener has already cleared the highlight state by the time this runs.
 */
export function readSectionDrop(
	event: DragEvent,
	sectionId: string,
	element: HTMLElement
): { draggedId: string; target: SectionDropTarget } | null {
	const draggedId = event.dataTransfer?.getData(SECTION_DRAG_TYPE);
	return draggedId ? { draggedId, target: dropTargetAt(event, sectionId, element) } : null;
}
