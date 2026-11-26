import { describe, expect, it } from 'vitest';
import { beatSlots } from './beatSlots';

describe('beatSlots', () => {
	it('gives a lone chord its whole beat', () => {
		expect(beatSlots([1, 3], 4)).toEqual([
			{ start: 0, end: 0.25 },
			{ start: 0.5, end: 0.75 }
		]);
	});

	it('splits a shared beat between its chords', () => {
		expect(beatSlots([4, 4.5], 4)).toEqual([
			{ start: 0.75, end: 0.875 },
			{ start: 0.875, end: 1 }
		]);
	});

	it('ends a slot at the next chord when that comes first', () => {
		expect(beatSlots([1, 1.5, 2], 2)).toEqual([
			{ start: 0, end: 0.25 },
			{ start: 0.25, end: 0.5 },
			{ start: 0.5, end: 1 }
		]);
	});
});
