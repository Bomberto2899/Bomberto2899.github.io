import { barAt, timeOf, type Timeline } from './timeline';
import type { CursorPosition } from './cursor.svelte';
import type { Instrument } from './styles';
import type { NoteEvent } from './arrange';

type Tone = typeof import('tone');

/** One synth per instrument; each plays a note event at an audio-context time. */
type Voice = (event: NoteEvent, time: number, seconds: number) => void;

/** Everything playback needs from the song and settings, rebuilt whenever either changes. */
export interface Arrangement {
	timeline: Timeline;
	events: NoteEvent[];
	tempo: number;
	loop: boolean;
}

const state = $state({ playing: false, currentBarId: null as string | null });

let tone: Tone | null = null;
let voices: Record<Instrument, Voice> | null = null;
let scheduled: number[] = [];
let current: Arrangement | null = null;

/** How much of each tone is sawtooth rather than triangle: 0 is round, 1 is buzzy. */
const BASS_BRIGHTNESS = 1 / 3;
const PIANO_BRIGHTNESS = 0.15;

/** Harmonic amplitudes of a waveform part way between a triangle (0) and a sawtooth (1). */
function blendPartials(brightness: number, count = 24): number[] {
	return Array.from({ length: count }, (_, i) => {
		const n = i + 1;
		const triangle = n % 2 === 1 ? (n % 4 === 1 ? 1 : -1) / (n * n) : 0;
		const sawtooth = 1 / n;
		return (1 - brightness) * triangle + brightness * sawtooth;
	});
}

/** Builds the band. All synthesized, so there is nothing to download or license. */
function createVoices(t: Tone): Record<Instrument, Voice> {
	const out = new t.Gain(0.8).toDestination();
	const midi = (n: number) => t.Frequency(n, 'midi').toFrequency();

	const piano = new t.PolySynth(t.Synth, {
		oscillator: { type: 'custom', partials: blendPartials(PIANO_BRIGHTNESS) },
		envelope: { attack: 0.005, decay: 0.8, sustain: 0.25, release: 0.6 }
	}).connect(out);
	piano.volume.value = -12;

	const bass = new t.MonoSynth({
		// Mostly triangle (warm) with a third of sawtooth (edge), through a filter that opens a little on each note.
		oscillator: { type: 'custom', partials: blendPartials(BASS_BRIGHTNESS) },
		envelope: { attack: 0.008, decay: 0.3, sustain: 0.6, release: 0.15 },
		filter: { Q: 1.3, type: 'lowpass' },
		filterEnvelope: { attack: 0.008, decay: 0.22, sustain: 0.32, baseFrequency: 205, octaves: 2.75 }
	}).connect(out);
	bass.volume.value = -7;

	const kick = new t.MembraneSynth({ pitchDecay: 0.04, octaves: 6 }).connect(out);
	kick.volume.value = -8;

	const snare = new t.NoiseSynth({
		noise: { type: 'white' },
		envelope: { attack: 0.001, decay: 0.15, sustain: 0 }
	}).connect(out);
	snare.volume.value = -16;

	const cymbal = (decay: number, resonance: number, volume: number) => {
		const synth = new t.MetalSynth({
			envelope: { attack: 0.001, decay, release: 0.05 },
			harmonicity: 5.1,
			modulationIndex: 32,
			resonance,
			octaves: 1.5
		}).connect(out);
		synth.volume.value = volume;
		return synth;
	};
	const hihat = cymbal(0.05, 4000, -26);
	const ride = cymbal(0.6, 6000, -30);

	return {
		piano: (e, time, seconds) => piano.triggerAttackRelease(e.notes.map(midi), seconds, time, e.velocity),
		bass: (e, time, seconds) => bass.triggerAttackRelease(midi(e.notes[0]), seconds, time, e.velocity),
		kick: (e, time) => kick.triggerAttackRelease('C1', '8n', time, e.velocity),
		snare: (e, time, seconds) => snare.triggerAttackRelease(seconds, time, e.velocity),
		hihat: (e, time, seconds) => hihat.triggerAttackRelease(200, seconds, time, e.velocity),
		ride: (e, time, seconds) => ride.triggerAttackRelease(300, seconds, time, e.velocity)
	};
}

/** Puts an arrangement on the transport, replacing what was there. Safe while playing. */
function schedule(t: Tone, arrangement: Arrangement) {
	const transport = t.getTransport();
	const ticks = (beats: number) => `${Math.round(beats * transport.PPQ)}i`;
	scheduled.forEach((id) => transport.clear(id));
	scheduled = [];

	transport.bpm.value = arrangement.tempo;
	transport.loop = arrangement.loop;
	transport.loopStart = 0;
	transport.loopEnd = ticks(arrangement.timeline.length);

	for (const event of arrangement.events) {
		scheduled.push(
			transport.schedule((time) => {
				const seconds = (event.duration * 60) / transport.bpm.value;
				voices![event.instrument](event, time, seconds);
			}, ticks(event.time))
		);
	}
	for (const bar of arrangement.timeline.bars) {
		scheduled.push(
			transport.schedule((time) => {
				t.getDraw().schedule(() => (state.currentBarId = bar.barId), time);
			}, ticks(bar.start))
		);
	}
	if (!arrangement.loop) {
		scheduled.push(
			transport.schedule((time) => t.getDraw().schedule(() => player.stop(), time), ticks(arrangement.timeline.length))
		);
	}
}

export const player = {
	get playing() {
		return state.playing;
	},
	get currentBarId() {
		return state.currentBarId;
	},

	/** Starts at a beat of the song. Must be called from a user gesture: browsers only start audio after one. */
	async play(arrangement: Arrangement, from: number) {
		if (arrangement.timeline.length === 0) return;
		tone ??= await import('tone');
		await tone.start();
		voices ??= createVoices(tone);
		current = arrangement;
		schedule(tone, arrangement);
		const transport = tone.getTransport();
		transport.start('+0.05', `${Math.round(from * transport.PPQ)}i`);
		state.playing = true;
		state.currentBarId = barAt(arrangement.timeline, from)?.barId ?? null;
	},

	/** Jumps to a bar and beat while playing; does nothing when stopped. */
	seek(position: CursorPosition) {
		if (!tone || !state.playing || !current) return;
		const to = timeOf(current.timeline, position);
		const transport = tone.getTransport();
		transport.ticks = Math.round(to * transport.PPQ);
		state.currentBarId = barAt(current.timeline, to)?.barId ?? null;
	},

	/** Applies changed song or settings while playing; does nothing when stopped. */
	update(arrangement: Arrangement) {
		if (!tone || !state.playing || arrangement === current) return;
		current = arrangement;
		schedule(tone, arrangement);
	},

	stop() {
		if (tone) {
			const transport = tone.getTransport();
			transport.stop();
			scheduled.forEach((id) => transport.clear(id));
			scheduled = [];
		}
		state.playing = false;
		state.currentBarId = null;
	}
};
