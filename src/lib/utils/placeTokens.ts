import type { Attachment } from 'svelte/attachments';

/** Space kept between neighbouring tokens, and between a token and its beat's start, in px. */
const GAP = 4;

/**
 * Places the absolutely positioned tokens (chords or lyrics) of one row of a bar. Each child
 * carries its slot as `--slot-start` / `--slot-end` (fractions of the row's width, see
 * beatSlots). With `align: 'center'` a token is centred in its slot, otherwise it starts just
 * inside it. Either way it never starts left of its slot, and is pushed right past the token
 * before it if they would overlap.
 * Re-runs when the row or any token changes size, e.g. a wider bar or a different notation.
 */
export function placeTokens({ align }: { align: 'start' | 'center' }): Attachment<HTMLElement> {
	return (row) => {
		const layout = () => {
			const width = row.clientWidth;
			let previousRight = -Infinity;
			for (const token of row.children as HTMLCollectionOf<HTMLElement>) {
				const style = getComputedStyle(token);
				const slotStart = parseFloat(style.getPropertyValue('--slot-start')) * width;
				const slotEnd = parseFloat(style.getPropertyValue('--slot-end')) * width;
				const ideal = align === 'center' ? (slotStart + slotEnd - token.offsetWidth) / 2 : slotStart + GAP;
				const left = Math.max(ideal, slotStart + GAP, previousRight + GAP);
				// Only write real changes, so this doesn't wake the style observer below in a loop.
				if (token.style.left !== `${left}px`) token.style.left = `${left}px`;
				previousRight = left + token.offsetWidth;
			}
		};

		const resizes = new ResizeObserver(layout);
		const observeAll = () => {
			resizes.disconnect();
			resizes.observe(row);
			for (const token of row.children) resizes.observe(token);
		};
		// Tokens added, removed, reordered or moved to another beat need laying out again.
		const mutations = new MutationObserver(() => {
			observeAll();
			layout();
		});
		mutations.observe(row, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
		observeAll();
		layout();

		return () => {
			resizes.disconnect();
			mutations.disconnect();
		};
	};
}
