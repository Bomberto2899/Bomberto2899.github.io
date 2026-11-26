<script lang="ts">
	import { playbackCursor } from '../../playback/cursor.svelte';
	import { player } from '../../playback/player.svelte';
	import { startCursorDrag } from '../../editor/cursorDrag';

	/**
	 * The playback start marker: a line with a handle on top, dragged to any element marked as a
	 * cursor target (see cursorDrag). Placed with `left` inside a positioned parent.
	 */
	let { left, title = 'Playback starts here. Drag to move it.' }: { left: string; title?: string } = $props();
</script>

<div
	class="play-cursor"
	style:left
	role="presentation"
	{title}
	onpointerdown={(e) => startCursorDrag(e, playbackCursor.set, player.seek)}
	onclick={(e) => e.stopPropagation()}
></div>

<style>
	.play-cursor {
		position: absolute;
		top: -0.45rem;
		bottom: 0;
		width: 2px;
		margin-left: -1px;
		background: var(--accent);
		z-index: 2;
		cursor: grab;
		touch-action: none;
	}

	.play-cursor::before {
		content: '';
		position: absolute;
		top: 0;
		left: 50%;
		transform: translateX(-50%);
		border: 0.4rem solid transparent;
		border-top: 0.5rem solid var(--accent);
		border-bottom: none;
	}

	/* A wider invisible grab area than the 2px line. */
	.play-cursor::after {
		content: '';
		position: absolute;
		inset: 0 -0.45rem;
	}

	:global(.dragging-cursor),
	:global(.dragging-cursor *) {
		cursor: grabbing !important;
		user-select: none;
	}

	@media print {
		.play-cursor {
			display: none;
		}
	}
</style>
