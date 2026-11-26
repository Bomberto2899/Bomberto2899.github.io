import type { Bar, ChordEvent, Section, Song } from '../model/types';
import { createId } from '../utils/id';
import { assignBeatPositions } from '../beats/beatAssignment';
import { getBeatsPerBar } from '../metadata/fieldRegistry';
import type { DraggedChord } from '../editor/chordDrag.svelte';
import { cloneBar, cloneSection, createBlankBar, createBlankSection, createBlankSong } from '../model/blankSong';

let song = $state<Song>(createBlankSong());
/** Set when a section is added from the UI so its view can open straight into renaming. */
let sectionAwaitingRename = $state<string | null>(null);

function findBar(barId: string): { section: Section; index: number } | null {
	for (const section of song.sections) {
		const index = section.bars.findIndex((b) => b.id === barId);
		if (index !== -1) return { section, index };
	}
	return null;
}

export function countBars(s: Song): number {
	return s.sections.reduce((total, section) => total + section.bars.length, 0);
}

export const songStore = {
	get song() {
		return song;
	},
	get sectionAwaitingRename() {
		return sectionAwaitingRename;
	},
	load(newSong: Song) {
		song = newSong;
	},
	replaceBar(barId: string, newBar: Bar) {
		const found = findBar(barId);
		if (!found) return;
		// Preserve the original id so keyed #each blocks don't remount the component mid-edit.
		found.section.bars[found.index] = { ...newBar, id: barId };
	},
	/**
	 * Appends a bar to the given section, or to the last section (creating one if there are none).
	 * Returns the new bar's id.
	 */
	addBar(sectionId?: string): string | undefined {
		let section = sectionId
			? song.sections.find((s) => s.id === sectionId)
			: song.sections[song.sections.length - 1];
		if (!section) {
			if (sectionId) return;
			song.sections.push(createBlankSection());
			section = song.sections[song.sections.length - 1];
		}
		const bar = createBlankBar();
		section.bars.push(bar);
		return bar.id;
	},
	/**
	 * Adds a chord on a beat, inserted in document order before the first chord at or after that
	 * beat, so unmarked chords around it keep their places.
	 */
	addChord(barId: string, chord: Omit<ChordEvent, 'id'> & { beat: number }) {
		const found = findBar(barId);
		if (!found) return;
		const chords = found.section.bars[found.index].chords;
		const positions = assignBeatPositions(chords, getBeatsPerBar(song.metadata));
		const next = positions.find((p) => p.position >= chord.beat);
		const index = next ? chords.indexOf(next.item) : chords.length;
		chords.splice(index, 0, { ...chord, id: createId() });
	},
	/** Puts a dragged chord on a beat: moved from its bar unless `copy`, or added fresh from the palette. */
	dropChord(dragged: DraggedChord, barId: string, beat: number, copy: boolean) {
		const { sourceId, ...chord } = dragged;
		if (sourceId && !copy) {
			const source = song.sections.flatMap((s) => s.bars).find((b) => b.chords.some((c) => c.id === sourceId));
			source?.chords.splice(source.chords.findIndex((c) => c.id === sourceId), 1);
		}
		this.addChord(barId, { ...chord, beat });
	},
	/** Inserts a copy of the bar right after it. */
	duplicateBar(barId: string) {
		const found = findBar(barId);
		if (!found) return;
		found.section.bars.splice(found.index + 1, 0, cloneBar($state.snapshot(found.section.bars[found.index])));
	},
	deleteBar(barId: string) {
		const found = findBar(barId);
		if (!found) return;
		found.section.bars.splice(found.index, 1);
	},
	addSection(name: string) {
		const section = createBlankSection(name);
		section.bars.push(createBlankBar());
		song.sections.push(section);
		sectionAwaitingRename = section.id;
	},
	clearSectionAwaitingRename() {
		sectionAwaitingRename = null;
	},
	renameSection(sectionId: string, name: string) {
		const section = song.sections.find((s) => s.id === sectionId);
		if (section) section.name = name;
	},
	/** Inserts a copy of the section (same name, so it shares its form-graph colour) right after it. */
	duplicateSection(sectionId: string) {
		const index = song.sections.findIndex((s) => s.id === sectionId);
		if (index === -1) return;
		song.sections.splice(index + 1, 0, cloneSection($state.snapshot(song.sections[index])));
	},
	/** Moves a section to just before (or after) another one. */
	moveSection(sectionId: string, targetId: string, after: boolean) {
		if (sectionId === targetId) return;
		const from = song.sections.findIndex((s) => s.id === sectionId);
		if (from === -1) return;
		const [moved] = song.sections.splice(from, 1);
		const to = song.sections.findIndex((s) => s.id === targetId);
		song.sections.splice(to === -1 ? from : to + (after ? 1 : 0), 0, moved);
	},
	deleteSection(sectionId: string) {
		song.sections = song.sections.filter((s) => s.id !== sectionId);
	},
	updateMetadataField(fieldId: string, value: string) {
		song.metadata = { ...song.metadata, [fieldId]: value };
	}
};
