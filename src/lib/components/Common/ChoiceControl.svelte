<script lang="ts" generics="T">
	/**
	 * A labelled choice: a row of buttons, one per choice, or a slider stepping through them.
	 * `inline` puts the label beside the control instead of above it, for toolbars.
	 */
	let {
		label,
		kind = 'buttons',
		choices,
		value,
		onChange,
		inline = false
	}: {
		label: string;
		kind?: 'buttons' | 'slider';
		choices: { value: T; label: string }[];
		value: T;
		onChange: (value: T) => void;
		inline?: boolean;
	} = $props();

	let index = $derived(choices.findIndex((c) => c.value === value));
</script>

<div class="field" class:inline>
	<span class="label">{label}</span>
	{#if kind === 'buttons'}
		<div class="toggle">
			{#each choices as choice (choice.value)}
				<button class:active={value === choice.value} onclick={() => onChange(choice.value)}>
					{choice.label}
				</button>
			{/each}
		</div>
	{:else}
		<label class="slider">
			<input
				type="range"
				min="0"
				max={choices.length - 1}
				step="1"
				value={index}
				aria-label={label}
				oninput={(e) => onChange(choices[e.currentTarget.valueAsNumber].value)}
			/>
			<span class="slider-value">{choices[index]?.label}</span>
		</label>
	{/if}
</div>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		font-size: 0.85rem;
	}

	.field.inline {
		flex-direction: row;
		align-items: center;
		gap: 0.4rem;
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

	.toggle button.active {
		background: var(--accent-fill);
		color: var(--on-accent);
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
		min-width: 3ch;
		font-variant-numeric: tabular-nums;
	}
</style>
