import { describe, expect, it } from 'vitest';
import { parseSong } from '../xml/parseSong';
import { barAt, songTimeline, timeOf } from './timeline';
import { arrange, swingTime } from './arrange';
import { STYLES } from './styles';

const SONG = parseSong(`<song>
	<metadata timesignature="4/4" key="C" />
	<section name="A">
		<bar>
			<chords>
				<chord>C</chord>
				<chord>Am</chord>
				<chord>F</chord>
				<chord beat="4">G7sus4</chord>
				<chord beat="4">G7</chord>
			</chords>
		</bar>
		<bar><chords><chord>Dm7</chord></chords></bar>
		<bar></bar>
	</section>
	<section name="B">
		<bar><chords><chord romannumerals="true">V7</chord><chord>nonsense</chord></chords></bar>
	</section>
</song>`);

describe('songTimeline', () => {
	const timeline = songTimeline(SONG);

	it('lays bars end to end across sections', () => {
		expect(timeline.bars.map((b) => b.start)).toEqual([0, 4, 8, 12]);
		expect(timeline.length).toBe(16);
	});

	it('gives each chord the span until the next one, with two chords sharing beat 4', () => {
		expect(timeline.chords.slice(0, 5).map((c) => [c.start, c.end])).toEqual([
			[0, 1],
			[1, 2],
			[2, 3],
			[3, 3.5],
			[3.5, 4]
		]);
	});

	it('stops a chord at an empty bar and skips chords that do not parse', () => {
		const dm7 = timeline.chords[5];
		expect([dm7.start, dm7.end]).toEqual([4, 8]);
		const g7 = timeline.chords[6];
		expect([g7.tones.root, g7.start, g7.end]).toEqual([7, 12, 16]);
		expect(timeline.chords).toHaveLength(7);
	});
});

describe('cursor positions', () => {
	const timeline = songTimeline(SONG);
	const [, second, third] = timeline.bars;

	it('turns a bar and beat into a beat of the song, and back', () => {
		expect(timeOf(timeline, { barId: third.barId, beat: 3 })).toBe(10);
		expect(barAt(timeline, 10)?.barId).toBe(third.barId);
		expect(barAt(timeline, 4)?.barId).toBe(second.barId);
	});

	it('starts from the top when the bar is gone', () => {
		expect(timeOf(timeline, { barId: 'deleted', beat: 3 })).toBe(0);
	});
});

describe('swingTime', () => {
	it('leaves downbeats alone and delays offbeats by the swing amount', () => {
		expect(swingTime(2, 1)).toBe(2);
		expect(swingTime(2.5, 0)).toBe(2.5);
		expect(swingTime(2.5, 1)).toBeCloseTo(2 + 2 / 3);
	});
});

describe('arrange', () => {
	const timeline = songTimeline(SONG);
	const of = (events: ReturnType<typeof arrange>, instrument: string) =>
		events.filter((e) => e.instrument === instrument);

	it('plays a walking bass in range, rooted on each chord change', () => {
		const bass = of(arrange(timeline, STYLES.swing, { bass: true, drums: false }), 'bass');
		expect(bass.every((e) => e.notes[0] >= 28 && e.notes[0] <= 43)).toBe(true);
		const dmBar = bass.filter((e) => e.time >= 4 && e.time < 8);
		expect(dmBar).toHaveLength(4);
		expect(dmBar[0].notes[0] % 12).toBe(2);
	});

	it('walks into the next chord with a chromatic approach note', () => {
		const twoBars = songTimeline(
			parseSong('<song><bar><chords><chord>Dm7</chord></chords></bar><bar><chords><chord>G7</chord></chords></bar></song>')
		);
		const bass = of(arrange(twoBars, STYLES.swing, { bass: true, drums: false }), 'bass');
		const beforeG7 = bass.find((e) => e.time === 3)!;
		const onG7 = bass.find((e) => e.time === 4)!;
		expect(Math.abs(beforeG7.notes[0] - onG7.notes[0])).toBe(1);
	});

	it('hits every chord change on the piano, even off the comping pattern', () => {
		const piano = of(arrange(timeline, STYLES.swing, { bass: true, drums: false }), 'piano');
		for (const chord of timeline.chords) {
			expect(piano.some((e) => Math.abs(e.time - swingTime(chord.start, STYLES.swing.swing)) < 0.001)).toBe(true);
		}
	});

	it('keeps the comping voicings in a narrow range', () => {
		const piano = of(arrange(timeline, STYLES.straight, { bass: true, drums: false }), 'piano');
		expect(piano.every((e) => e.notes.every((n) => n >= 50 && n <= 74))).toBe(true);
	});

	it('leads each voice to the nearest note of the next chord', () => {
		const iiVI = songTimeline(
			parseSong(
				'<song><bar><chords><chord>Dm7</chord></chords></bar><bar><chords><chord>G7</chord></chords></bar><bar><chords><chord>Cmaj7</chord></chords></bar></song>'
			)
		);
		const [dm7, g7, cmaj7] = of(arrange(iiVI, STYLES.straight, { bass: false, drums: false }), 'piano')
			.filter((e) => e.time % 4 === 0)
			.map((e) => e.notes);
		// Rootless: F A C → F B D → E G B. The dominant is lifted to put its top note above the
		// ii chord's, then resolves with each voice moving at most a whole step.
		const pcs = (notes: number[]) => notes.map((n) => n % 12).sort((a, b) => a - b);
		expect(pcs(dm7)).toEqual([0, 5, 9]);
		expect(pcs(g7)).toEqual([2, 5, 11]);
		expect(pcs(cmaj7)).toEqual([4, 7, 11]);
		const maxStep = (a: number[], b: number[]) => Math.max(...a.map((n, i) => Math.abs(n - b[i])));
		expect(maxStep(g7, cmaj7)).toBeLessThanOrEqual(2);
		expect(Math.max(...g7)).toBeGreaterThan(Math.max(...dm7));
	});

	it('keeps the top note after a dominant instead of dropping it', () => {
		// In Bb: F13 is voiced A Eb G D, and Bbmaj7/Eb should hold that D on top.
		const song = songTimeline(
			parseSong(
				'<song><metadata key="Bb" />' +
					['ii7', 'V13', 'Imaj7/4']
						.map((c) => `<bar><chords><chord romannumerals="true">${c}</chord></chords></bar>`)
						.join('') +
					'</song>'
			)
		);
		const [, v13, one] = of(arrange(song, STYLES.straight, { bass: false, drums: false }), 'piano')
			.filter((e) => e.time % 4 === 0)
			.map((e) => e.notes);
		expect(Math.max(...one)).toBe(Math.max(...v13));
	});

	it('swings offbeats in the swing style only', () => {
		const offbeat = (style: typeof STYLES.swing) =>
			of(arrange(timeline, style, { bass: true, drums: true }), 'ride')
				.concat(of(arrange(timeline, style, { bass: true, drums: true }), 'hihat'))
				.some((e) => e.time % 1 === 0.5);
		expect(offbeat(STYLES.straight)).toBe(true);
		expect(offbeat(STYLES.swing)).toBe(false);
	});

	it('plays no piano or bass in a bar without chords', () => {
		const events = arrange(timeline, STYLES.swing, { bass: true, drums: true });
		const inEmptyBar = events.filter((e) => e.time >= 8 && e.time < 12);
		expect(inEmptyBar.some((e) => e.instrument === 'piano' || e.instrument === 'bass')).toBe(false);
		expect(events.filter((e) => e.instrument !== 'piano' && e.instrument !== 'bass').every((e) => e.time + e.duration <= 16)).toBe(true);
	});

	it('leaves out the bass when it is off', () => {
		expect(of(arrange(timeline, STYLES.swing, { bass: false, drums: true }), 'bass')).toHaveLength(0);
	});

	it('leaves out drums when they are off', () => {
		const events = arrange(timeline, STYLES.straight, { bass: true, drums: false });
		expect(events.every((e) => e.instrument === 'piano' || e.instrument === 'bass')).toBe(true);
		expect(of(arrange(timeline, STYLES.straight, { bass: true, drums: true }), 'kick')).toHaveLength(8);
	});
});
