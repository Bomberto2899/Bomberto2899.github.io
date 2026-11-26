import type { Song } from '../model/types';
import { getSongName } from '../metadata/fieldRegistry';

/**
 * Opens the browser's print dialog, where "Save as PDF" writes the file. The print styles
 * leave only the bars, laid out with the current view settings. The page title becomes the
 * suggested filename, so it is set to the song's name for the duration of the dialog.
 */
export function exportPdf(song: Song): void {
	const previousTitle = document.title;
	document.title = getSongName(song.metadata) || 'leadsheet';
	window.addEventListener('afterprint', () => (document.title = previousTitle), { once: true });
	window.print();
}
