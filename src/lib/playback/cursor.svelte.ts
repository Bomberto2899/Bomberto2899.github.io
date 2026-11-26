import type { Song } from '../model/types';
import { getBeatsPerBar } from '../metadata/fieldRegistry';

/** Where playback starts: a beat (1-based) in a bar. */
export interface CursorPosition {
	barId: string;
	beat: number;
}

const state = $state<{ position: CursorPosition | null }>({ position: null });

export const playbackCursor = {
	set(position: CursorPosition) {
		state.position = position;
	},

	/**
	 * The cursor in this song: where it was put, or the first beat of the song when it was never
	 * moved or its bar has been deleted. Null for a song with no bars.
	 */
	resolve(song: Song): CursorPosition | null {
		const bars = song.sections.flatMap((section) => section.bars);
		if (bars.length === 0) return null;
		const position = state.position;
		if (!position || !bars.some((bar) => bar.id === position.barId)) return { barId: bars[0].id, beat: 1 };
		return { ...position, beat: Math.min(position.beat, getBeatsPerBar(song.metadata)) };
	}
};
