<script lang="ts">
	import type { Metadata } from '../../model/types';
	import { metadataFieldRegistry } from '../../metadata/fieldRegistry';
	import { songStore } from '../../state/songStore.svelte';
	import { notationMode, type NotationMode } from '../../state/notationMode.svelte';
	import { VIEW_OPTIONS, viewOptions } from '../../state/viewOptions.svelte';
	import MetadataFieldInput from './MetadataFieldInput.svelte';
	import ChoiceControl from '../Common/ChoiceControl.svelte';

	let { metadata }: { metadata: Metadata } = $props();

	const NOTATION_CHOICES: { value: NotationMode; label: string }[] = [
		{ value: 'literal', label: 'Literal' },
		{ value: 'roman', label: 'Roman numerals' }
	];
</script>

<div class="panel">
	{#each metadataFieldRegistry as field (field.id)}
		<MetadataFieldInput
			{field}
			value={metadata[field.id] ?? field.serialize(field.default)}
			onCommit={(raw) => songStore.updateMetadataField(field.id, raw)}
		/>
	{/each}

	<ChoiceControl
		label="Notation display"
		choices={NOTATION_CHOICES}
		value={notationMode.current}
		onChange={(mode) => notationMode.set(mode)}
	/>

	{#each VIEW_OPTIONS as option (option.name)}
		<ChoiceControl
			label={option.label}
			kind={option.kind}
			choices={option.choices}
			value={viewOptions.get(option.name)}
			onChange={(value) => viewOptions.set(option.name, value)}
		/>
	{/each}
</div>

<style>
	.panel {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		align-items: flex-end;
		padding: 0.75rem 1rem;
		background: var(--surface);
		border-bottom: 1px solid var(--border);
	}
</style>
