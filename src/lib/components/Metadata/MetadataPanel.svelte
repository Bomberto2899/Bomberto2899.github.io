<script lang="ts">
	import type { Metadata } from '../../model/types';
	import { metadataFieldRegistry } from '../../metadata/fieldRegistry';
	import { songStore } from '../../state/songStore.svelte';
	import { notationMode } from '../../state/notationMode.svelte';
	import { VIEW_OPTIONS, viewOptions } from '../../state/viewOptions.svelte';
	import MetadataFieldInput from './MetadataFieldInput.svelte';

	let { metadata }: { metadata: Metadata } = $props();
</script>

<div class="panel">
	{#each metadataFieldRegistry as field (field.id)}
		<MetadataFieldInput
			{field}
			value={metadata[field.id] ?? field.serialize(field.default)}
			onCommit={(raw) => songStore.updateMetadataField(field.id, raw)}
		/>
	{/each}

	<div class="field">
		<span class="label">Notation display</span>
		<div class="toggle">
			<button
				class:active={notationMode.current === 'literal'}
				onclick={() => notationMode.set('literal')}
			>
				Literal
			</button>
			<button
				class:active={notationMode.current === 'roman'}
				onclick={() => notationMode.set('roman')}
			>
				Roman numerals
			</button>
		</div>
	</div>

	{#each VIEW_OPTIONS as option (option.name)}
		<div class="field">
			<span class="label">{option.label}</span>
			{#if option.kind === 'buttons'}
				<div class="toggle">
					{#each option.choices as choice (choice.value)}
						<button
							class:active={viewOptions.get(option.name) === choice.value}
							onclick={() => viewOptions.set(option.name, choice.value)}
						>
							{choice.label}
						</button>
					{/each}
				</div>
			{:else}
				{@const index = option.choices.findIndex((c) => c.value === viewOptions.get(option.name))}
				<label class="slider">
					<input
						type="range"
						min="0"
						max={option.choices.length - 1}
						step="1"
						value={index}
						oninput={(e) => viewOptions.set(option.name, option.choices[e.currentTarget.valueAsNumber].value)}
					/>
					<span class="slider-value">{option.choices[index].label}</span>
				</label>
			{/if}
		</div>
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

	.field {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		font-size: 0.85rem;
	}

	.label {
		color: var(--text-muted);
		font-size: 0.75rem;
		text-transform: uppercase;
		letter-spacing: 0.03em;
	}

	.toggle {
		display: flex;
		border: 1px solid var(--border-strong);
		border-radius: 4px;
		overflow: hidden;
	}

	/* The buttons share out any extra width when the label above is wider than the toggle. */
	.toggle button {
		flex: 1 1 auto;
		border: none;
		background: var(--field-bg);
		padding: 0.3rem 0.6rem;
		font-size: 0.85rem;
		cursor: pointer;
	}

	.slider {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		height: 1.9rem;
	}

	.slider input {
		width: 5rem;
		accent-color: var(--accent-fill);
	}

	.slider-value {
		min-width: 1ch;
		font-variant-numeric: tabular-nums;
	}

	.toggle button.active {
		background: var(--accent-fill);
		color: var(--on-accent);
	}
</style>
