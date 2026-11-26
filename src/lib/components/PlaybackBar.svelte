<script lang="ts">
	import { songStore } from '../state/songStore.svelte';
	import { optionControl, viewOptions, type ViewOption } from '../state/viewOptions.svelte';
	import { songTimeline, timeOf } from '../playback/timeline';
	import { playbackCursor } from '../playback/cursor.svelte';
	import { arrange } from '../playback/arrange';
	import { STYLES } from '../playback/styles';
	import { player, type Arrangement } from '../playback/player.svelte';
	import ChoiceControl from './Common/ChoiceControl.svelte';

	const CONTROLS = (['playStyle', 'tempo', 'bass', 'drums', 'loop'] as ViewOption[]).map(optionControl);

	let arrangement: Arrangement = $derived.by(() => {
		const timeline = songTimeline(songStore.song);
		return {
			timeline,
			events: arrange(timeline, STYLES[viewOptions.get('playStyle')], {
				bass: viewOptions.get('bass'),
				drums: viewOptions.get('drums')
			}),
			tempo: viewOptions.get('tempo'),
			loop: viewOptions.get('loop')
		};
	});

	$effect(() => player.update(arrangement));

	function toggle() {
		if (player.playing) player.stop();
		else {
			const cursor = playbackCursor.resolve(songStore.song);
			player.play(arrangement, cursor ? timeOf(arrangement.timeline, cursor) : 0);
		}
	}

	function onKeydown(event: KeyboardEvent) {
		const target = event.target as HTMLElement;
		const typing = target.closest('input, textarea, select, button, [contenteditable]');
		if (event.key !== ' ' || typing || event.repeat) return;
		event.preventDefault();
		toggle();
	}
</script>

<svelte:window onkeydown={onKeydown} />

<div class="playback">
	<button class="play" class:active={player.playing} onclick={toggle} title="Play / stop (Space)">
		{player.playing ? '■ Stop' : '▶ Play'}
	</button>
	{#each CONTROLS as option (option.name)}
		<ChoiceControl
			inline
			label={option.label}
			kind={option.kind}
			choices={option.choices}
			value={viewOptions.get(option.name)}
			onChange={(value) => viewOptions.set(option.name, value)}
		/>
	{/each}
</div>

<style>
	.playback {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.9rem;
		margin-left: auto;
	}

	.play {
		min-width: 5.5rem;
		font-variant-numeric: tabular-nums;
	}
</style>
