import type { Attachment } from 'svelte/attachments';

/** Space kept between neighbouring tokens, in px. */
const GAP = 4;

/**
 * Keeps the absolutely placed tokens in a row from overlapping. Each child sits at its own
 * `left` (its beat) unless that would run into the token before it; then it is pushed right to
 * just after that token, through the `--min-left` its `left` rule takes the max with.
 * Re-runs when the row or any token changes size, e.g. a wider bar or a different notation.
 */
export function separateTokens(): Attachment<HTMLElement> {
	return (row) => {
		const layout = () => {
			const tokens = [...row.children] as HTMLElement[];
			for (const token of tokens) token.style.removeProperty('--min-left');
			let previousRight = -Infinity;
			for (const token of tokens) {
				const minLeft = previousRight + GAP;
				const left = Math.max(token.offsetLeft, minLeft);
				if (token.offsetLeft < minLeft) token.style.setProperty('--min-left', `${minLeft}px`);
				previousRight = left + token.offsetWidth;
			}
		};

		const resizes = new ResizeObserver(layout);
		const observeAll = () => {
			resizes.disconnect();
			resizes.observe(row);
			for (const token of row.children) resizes.observe(token);
		};
		// Tokens added, removed or reordered need observing and laying out again.
		const mutations = new MutationObserver(() => {
			observeAll();
			layout();
		});
		mutations.observe(row, { childList: true });
		observeAll();
		layout();

		return () => {
			resizes.disconnect();
			mutations.disconnect();
		};
	};
}
