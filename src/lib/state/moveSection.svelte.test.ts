import { describe, expect, it } from 'vitest';
import { songStore } from './songStore.svelte';
import { createBlankSection, createBlankSong } from '../model/blankSong';

function load(...names: string[]) {
	const song = createBlankSong();
	song.sections = names.map((n) => createBlankSection(n));
	songStore.load(song);
	return Object.fromEntries(song.sections.map((s) => [s.name, s.id]));
}
const order = () => songStore.song.sections.map((s) => s.name).join('');

describe('moveSection', () => {
	it('moves a section before another', () => {
		const ids = load('A', 'B', 'C');
		songStore.moveSection(ids.C, ids.A, false);
		expect(order()).toBe('CAB');
	});
	it('moves a section after another', () => {
		const ids = load('A', 'B', 'C');
		songStore.moveSection(ids.A, ids.C, true);
		expect(order()).toBe('BCA');
		songStore.moveSection(ids.A, ids.B, true);
		expect(order()).toBe('BAC');
	});
	it('leaves the order alone when dropped on itself', () => {
		const ids = load('A', 'B', 'C');
		songStore.moveSection(ids.B, ids.B, true);
		expect(order()).toBe('ABC');
	});
});
