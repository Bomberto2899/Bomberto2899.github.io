import type { TransitionConfig } from 'svelte/transition';
import { cubicInOut } from 'svelte/easing';

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * A macOS-style "genie" transition: the element is sucked into (or pours out of) the element
 * matching `target`, like a window minimising into the Dock. The edge facing the target first
 * pinches into a funnel the target's width and leans toward it, then the whole thing slides
 * and shrinks into it.
 * Works as `in:`, `out:` or `transition:`; skipped when the user prefers reduced motion.
 */
export function genie(node: HTMLElement, { target, duration = 550 }: { target: string; duration?: number }): TransitionConfig {
	const dock = document.querySelector(target);
	if (!dock || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return { duration: 0 };

	const from = node.getBoundingClientRect();
	const to = dock.getBoundingClientRect();
	const W = from.width;
	const H = from.height;
	const dx = to.left + to.width / 2 - (from.left + W / 2);
	const dy = to.top + to.height / 2 - (from.top + H / 2);
	const sx = to.width / W;
	const sy = to.height / H;
	const funnelHalf = Math.min(W, to.width) / 2;
	const targetAbove = dy < 0;
	// The near edge leans toward the target while the funnel forms (skew about the centre).
	const nearEdgeOffset = targetAbove ? -H / 2 : H / 2;
	const maxLean = Math.tan((50 * Math.PI) / 180);

	return {
		duration,
		easing: cubicInOut,
		css: (t) => {
			const p = 1 - t; // 0 = open, 1 = in the dock
			const pinch = clamp01(p / 0.45); // the near edge narrows and leans first…
			const slide = clamp01((p - 0.25) / 0.75); // …then everything follows it in

			const nearL = lerp(0, W / 2 - funnelHalf, pinch);
			const nearR = lerp(W, W / 2 + funnelHalf, pinch);
			const farL = lerp(0, W / 2 - funnelHalf, slide);
			const farR = lerp(W, W / 2 + funnelHalf, slide);
			const [topL, topR, bottomL, bottomR] = targetAbove ? [nearL, nearR, farL, farR] : [farL, farR, nearL, nearR];

			const lean = 0.35 * dx * pinch * (1 - slide);
			const skew = Math.max(-maxLean, Math.min(maxLean, lean / nearEdgeOffset));

			return `
				transform-origin: center;
				transform: translate(${dx * slide}px, ${dy * slide}px) scale(${lerp(1, sx, slide)}, ${lerp(1, sy, slide)}) skewX(${Math.atan(skew)}rad);
				clip-path: polygon(${topL}px 0, ${topR}px 0, ${bottomR}px ${H}px, ${bottomL}px ${H}px);
				opacity: ${1 - 0.9 * clamp01((p - 0.75) / 0.25)};
			`;
		}
	};
}
