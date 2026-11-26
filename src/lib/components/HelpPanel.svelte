<script lang="ts">
	import { ALIAS_HELP } from '../editor/aliases';

	let { onClose }: { onClose: () => void } = $props();

	const EXAMPLE_BAR = `<bar>
	<chords>
		<chord>C</chord>
		<chord>Am</chord>
		<chord beat="4">F</chord>
		<chord beat="4">G7</chord>
	</chords>
	<lyrics>
		<lyric>Some words</lyric>
		<lyric beat="3">more words</lyric>
	</lyrics>
</bar>`;
</script>

<div class="help">
	<div class="help-header">
		<h2>Help</h2>
		<button class="close" onclick={onClose} title="Close help">&times;</button>
	</div>

	<div class="columns">
		<div>
			<h3>Structure of a bar</h3>
			<p>Click a bar to edit it as XML. A bar looks like this:</p>
			<pre>{EXAMPLE_BAR}</pre>
			<ul>
				<li>
					<code>&lt;chords&gt;</code> and <code>&lt;lyrics&gt;</code> are both optional.
				</li>
				<li>
					Chords and lyrics without a <code>beat</code> are spread over the beats that aren't
					taken yet.
				</li>
				<li>
					<code>beat="N"</code> places it on beat N. Several on the same beat share that beat
					(above, F and G7 split beat 4).
				</li>
				<li>
					<code>romannumerals="true"</code> on a chord means it's written as a roman numeral
					(e.g. <code>IV</code>) relative to the song's key.
				</li>
				<li>
					Secondary chords: <code>V/V</code> is the V of the V key (D in C), <code>ii/V</code> is
					Am in C. They chain: <code>V/V/V</code>.
				</li>
				<li>
					Bass notes: a final <code>/</code> plus a scale degree of the key, e.g.
					<code>IVmaj7/5</code> is Fmaj7/G and <code>V7#5/b2</code> is G7#5/Db in C. Literal chords
					use a note: <code>Fmaj7/G</code>.
				</li>
				<li>
					<code>-</code> means minor and <code>+</code> means major, in both notations
					(<code>C-7</code>, <code>IV-</code>, <code>ii+</code>). Augmented is written
					<code>aug</code> (<code>Vaug</code>).
				</li>
				<li>
					Flats (<code>b</code>) are shown as ♭ and <code>maj</code> as Δ.
				</li>
				<li>
					With Degree colours on, each chord is coloured by its root's scale degree in the key, and a
					slash bass by its own degree.
				</li>
				<li>
					The Chord palette lists the key's chords; drag its header to move it, or click its yellow button to minimise it into the ♪ Chords button in the toolbar. Pick a colour tone in its dropdown,
					then drag the chord onto a beat of a bar. It's written in the notation you're viewing.
				</li>
				<li>
					Chords already in a bar can be dragged to another beat or bar. Hold <kbd>Ctrl</kbd> while
					dropping to copy instead of move. A plain click still opens the bar's XML.
				</li>
				<li>
					While you drag a chord, a dashed bar appears after each section's last bar. Drop the chord
					there to add a new bar with the chord on that beat.
				</li>
				<li>
					Drag a section by the ⠿ grip left of its name to move it before or after another section.
				</li>
				<li>
					Chords and lyrics without a <code>beat</code> keep their written order: one written after
					<code>beat="2"</code> goes after beat 2.
				</li>
			</ul>
		</div>

		<div>
			<h3>Editor keys</h3>
			<dl>
				<dt><kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Enter</kbd> or click outside</dt>
				<dd>Save the bar</dd>
				<dt><kbd>Esc</kbd></dt>
				<dd>Cancel your changes</dd>
				<dt><kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd></dt>
				<dd>Indent / outdent the line</dd>
			</dl>

			<h3>\ shortcuts</h3>
			<p>Type the shortcut, then press <kbd>Tab</kbd>.</p>
			<dl>
				{#each ALIAS_HELP as { alias, description } (alias)}
					<dt><code>{alias}</code></dt>
					<dd>{description}</dd>
				{/each}
			</dl>

			<h3>Playback</h3>
			<p>
				<kbd>Space</kbd> (outside the editor) or ▶ Play plays the sheet with piano, bass and drums.
				Swing plays offbeat eighths long-short and walks the bass; Straight plays them evenly.
				Changes to the sheet, tempo or style apply while it plays. Playback starts at the ▼ cursor:
				drag it to any beat of any bar. Dropping it while playing jumps there.
			</p>
		</div>
	</div>
</div>

<style>
	.help {
		margin-top: 0.5rem;
		padding: 0.75rem 1rem;
		border: 1px solid var(--border);
		border-radius: 4px;
		background: var(--surface);
		font-size: 0.85rem;
		color: var(--text);
	}

	.help-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	h2 {
		margin: 0;
		font-size: 1rem;
	}

	h3 {
		margin: 0.75rem 0 0.35rem;
		font-size: 0.8rem;
		text-transform: uppercase;
		letter-spacing: 0.03em;
		color: var(--text-muted);
	}

	.columns {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
		gap: 0 1.5rem;
	}

	p {
		margin: 0.35rem 0;
	}

	pre {
		margin: 0.35rem 0;
		padding: 0.5rem;
		background: var(--surface);
		border-radius: 4px;
		font-size: 0.8rem;
		tab-size: 2;
		overflow-x: auto;
	}

	code,
	pre,
	kbd {
		font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
	}

	kbd {
		padding: 0 0.25rem;
		border: 1px solid var(--border-strong);
		border-bottom-width: 2px;
		border-radius: 3px;
		font-size: 0.75rem;
		background: var(--field-bg);
	}

	ul {
		margin: 0.35rem 0;
		padding-left: 1.1rem;
	}

	li {
		margin: 0.2rem 0;
	}

	dl {
		margin: 0.35rem 0;
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 0.3rem 0.75rem;
	}

	dt {
		font-weight: 600;
	}

	dd {
		margin: 0;
	}

	.close {
		border: none;
		background: transparent;
		color: var(--text-faint);
		font-size: 1.1rem;
		line-height: 1;
		cursor: pointer;
		padding: 0.2rem 0.4rem;
	}

	.close:hover {
		color: var(--text);
	}
</style>
