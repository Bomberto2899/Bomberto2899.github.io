<script lang="ts">
	import { onMount, tick } from 'svelte';
	import type { Metadata, Section } from '../../model/types';
	import { songStore } from '../../state/songStore.svelte';
	import BarView from './BarView.svelte';
	import BarRenderer from './BarRenderer.svelte';
	import { chordDragActive } from '../../editor/chordDrag.svelte';
	import { createBlankBar } from '../../model/blankSong';
	import { viewOptions } from '../../state/viewOptions.svelte';
	import { playbackCursor } from '../../playback/cursor.svelte';
	import PlayCursor from './PlayCursor.svelte';
	import {
		isSectionDrag,
		readSectionDrop,
		sectionDrag,
		startSectionDrag,
		updateSectionDropTarget
	} from '../../editor/sectionDrag.svelte';

	let {
		section,
		firstBarNumber,
		metadata
	}: { section: Section; firstBarNumber: number; metadata: Metadata } = $props();

	let collapsed = $state(false);
	let editing = $state(false);
	let draft = $state('');
	let inputEl = $state<HTMLInputElement | undefined>(undefined);
	let sectionEl = $state<HTMLElement | undefined>(undefined);

	let dropSide = $derived(
		sectionDrag.target?.sectionId === section.id && sectionDrag.draggedId !== section.id
			? sectionDrag.target.after
				? 'after'
				: 'before'
			: null
	);

	function onSectionDragOver(event: DragEvent) {
		if (!isSectionDrag(event) || !sectionEl) return;
		event.preventDefault();
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
		updateSectionDropTarget(event, section.id, sectionEl);
	}

	function onSectionDrop(event: DragEvent) {
		if (!sectionEl) return;
		const dropped = readSectionDrop(event, section.id, sectionEl);
		if (!dropped) return;
		event.preventDefault();
		songStore.moveSection(dropped.draggedId, dropped.target.sectionId, dropped.target.after);
	}

	async function startRename() {
		draft = section.name;
		editing = true;
		await tick();
		inputEl?.focus();
		inputEl?.select();
	}

	function commitRename() {
		if (!editing) return;
		editing = false;
		songStore.renameSection(section.id, draft.trim());
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			event.preventDefault();
			commitRename();
		} else if (event.key === 'Escape') {
			event.preventDefault();
			editing = false;
		}
	}

	function deleteSection() {
		const label = section.name ? `"${section.name}"` : 'this section';
		if (
			section.bars.length === 0 ||
			confirm(`Delete ${label} and its ${section.bars.length} bar(s)?`)
		) {
			songStore.deleteSection(section.id);
		}
	}

	/**
	 * Where the playback cursor sits in this section while it's minimised (its bars aren't drawn to
	 * show it), as a bar number and beat; null when it's elsewhere or the section is open.
	 */
	let hiddenCursor = $derived.by(() => {
		if (!collapsed) return null;
		const cursor = playbackCursor.resolve(songStore.song);
		const index = section.bars.findIndex((bar) => bar.id === cursor?.barId);
		return index < 0 ? null : { barNumber: firstBarNumber + index, beat: cursor!.beat };
	});

	/** Stands in for the bar a chord dropped after the last bar creates. */
	const ghostBar = createBlankBar();

	onMount(() => {
		if (songStore.sectionAwaitingRename === section.id) {
			songStore.clearSectionAwaitingRename();
			startRename();
		}
	});
</script>

<section
	bind:this={sectionEl}
	class="section"
	class:collapsed
	class:dragging={sectionDrag.draggedId === section.id}
	class:drop-before={dropSide === 'before'}
	class:drop-after={dropSide === 'after'}
	ondragover={onSectionDragOver}
	ondrop={onSectionDrop}
>
	<!-- Minimised, the header takes the playback cursor in place of its bars, at the section's start. -->
	<div
		class="section-header"
		class:unnamed={!section.name && !editing}
		data-cursor-bar={collapsed ? section.bars[0]?.id : undefined}
		data-cursor-beats={collapsed && section.bars.length > 0 ? 1 : undefined}
	>
		<span
			class="grip"
			draggable="true"
			role="button"
			tabindex="-1"
			aria-label="Drag to reorder this section"
			title="Drag to reorder this section"
			ondragstart={(e) => startSectionDrag(e, section.id, sectionEl)}
		>
			⠿
		</span>
		<button
			class="collapse"
			onclick={() => (collapsed = !collapsed)}
			title={collapsed ? 'Expand this section' : 'Minimise this section'}
			aria-expanded={!collapsed}
		>
			{collapsed ? '▸' : '▾'}
		</button>
		{#if editing}
			<input
				bind:this={inputEl}
				bind:value={draft}
				class="name-input"
				placeholder="Section name"
				onblur={commitRename}
				onkeydown={onKeydown}
			/>
		{:else}
			<button class="name" onclick={startRename} title="Rename this section">
				{section.name || '+ Name section'}
			</button>
		{/if}
		{#if hiddenCursor}
			<span class="cursor-slot">
				<PlayCursor
					left="50%"
					title="Playback starts in this section, at bar {hiddenCursor.barNumber} beat {hiddenCursor.beat}. Drag to move it."
				/>
			</span>
		{/if}
		{#if collapsed}
			<span class="summary">
				{section.bars.length} {section.bars.length === 1 ? 'bar' : 'bars'}
			</span>
		{/if}
		<button
			class="section-action"
			onclick={() => songStore.duplicateSection(section.id)}
			title="Duplicate this section"
		>
			⧉
		</button>
		<button class="section-action delete-section" onclick={deleteSection} title="Delete this section">
			&times;
		</button>
	</div>

	<div class="section-body">
		<div class="bar-grid" style:--bars-per-line={viewOptions.get('barsPerLine')}>
			{#each section.bars as bar, i (bar.id)}
				<BarView {bar} barNumber={firstBarNumber + i} {metadata} />
			{/each}
			{#if chordDragActive.current && !collapsed}
				<!-- Dropping a chord after the last bar adds a bar there with the chord in it. -->
				<div class="ghost-bar" title="Drop to add a bar">
					<BarRenderer
						bar={ghostBar}
						barNumber={firstBarNumber + section.bars.length}
						{metadata}
						onChordDrop={(chord, beat, copy) => {
							const barId = songStore.addBar(section.id);
							if (barId) songStore.dropChord(chord, barId, beat, copy);
						}}
					/>
				</div>
			{/if}
		</div>

		<button class="add-bar" onclick={() => songStore.addBar(section.id)}>+ Add bar</button>
	</div>
</section>

<style>
	.section {
		position: relative;
		/* Padding rather than margin, so the gap between sections still takes a dropped section. */
		padding-top: 0.75rem;
	}

	.section.dragging {
		opacity: 0.4;
	}

	/* A line where a dragged section would land. */
	.drop-before::before,
	.drop-after::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		height: 2px;
		border-radius: 1px;
		background: var(--accent);
		pointer-events: none;
	}

	.drop-before::before {
		top: 0.3rem;
	}

	.drop-after::after {
		bottom: -0.45rem;
	}

	.grip {
		margin-left: -1rem;
		width: 1rem;
		text-align: center;
		font-size: 0.9rem;
		color: var(--text-ghost);
		cursor: grab;
		user-select: none;
		opacity: 0;
	}

	.section-header:hover .grip {
		opacity: 1;
	}

	.grip:hover {
		color: var(--accent);
	}

	.section-header {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		padding-left: 0.75rem;
	}

	.name {
		border: none;
		background: transparent;
		padding: 0.1rem 0.2rem;
		font-size: 1rem;
		font-weight: 700;
		color: var(--text);
		cursor: pointer;
		border-radius: 3px;
	}

	.name:hover {
		background: var(--surface);
	}

	.unnamed .name {
		font-weight: 400;
		font-size: 0.8rem;
		color: var(--text-faint);
	}

	.name-input {
		font-size: 1rem;
		font-weight: 700;
		padding: 0.1rem 0.3rem;
		border: 1px solid var(--accent-soft);
		border-radius: 3px;
	}

	.collapse,
	.section-action,
	.add-bar {
		border: none;
		background: transparent;
		color: var(--text-ghost);
		cursor: pointer;
	}

	.collapse {
		width: 1.25rem;
		padding: 0.1rem 0;
		font-size: 0.8rem;
		color: var(--text-faint);
	}

	.collapse:hover,
	.section-action:hover {
		color: var(--accent);
	}

	/* Room for the playback cursor beside the summary of a minimised section. */
	.cursor-slot {
		position: relative;
		align-self: stretch;
		width: 1rem;
		margin-top: 0.45rem;
	}

	.summary {
		font-size: 0.8rem;
		color: var(--text-faint);
	}

	.section-action {
		font-size: 1rem;
		line-height: 1;
		padding: 0.2rem 0.4rem;
		opacity: 0;
	}

	.section-header:hover .section-action,
	.section-action:focus-visible {
		opacity: 1;
	}

	/* Bars keep their own width and only shrink when a line of them doesn't fit the window. */
	.bar-grid {
		--bar-width: 28rem;
		display: grid;
		grid-template-columns: repeat(var(--bars-per-line), minmax(0, var(--bar-width)));
		column-gap: 0.5rem;
	}

	.collapsed .section-body {
		display: none;
	}

	.ghost-bar {
		opacity: 0.6;
		outline: 1px dashed var(--accent-soft);
		outline-offset: -2px;
		border-radius: 4px;
	}

	.delete-section:hover {
		color: var(--danger);
	}

	.add-bar {
		margin-left: 2.25rem;
		font-size: 0.8rem;
		padding: 0.1rem 0.2rem;
	}

	.add-bar:hover {
		color: var(--accent);
	}

	@media print {
		/* A printed leadsheet always shows every bar, even from minimised sections. */
		.collapsed .section-body {
			display: block;
		}

		.grip,
		.collapse,
		.summary,
		.section-action,
		.add-bar,
		.unnamed {
			display: none;
		}
	}
</style>
