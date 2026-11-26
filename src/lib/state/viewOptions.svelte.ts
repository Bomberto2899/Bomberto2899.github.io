/** View preferences, remembered in localStorage. Add one here and the panel shows a control for it. */

/** One value an option can take, with the text its control shows for it. */
interface Choice<T> {
	value: T;
	label: string;
}

/**
 * A view option: a row of buttons (one per choice) or a slider stepping through the choices.
 * Every option is a list of choices, so storing, checking and showing them is the same for all.
 */
interface Option<T> {
	kind: 'buttons' | 'slider';
	/** False for options set by their own control elsewhere, e.g. the palette's ♪ Chords button. */
	inPanel?: boolean;
	label: string;
	storageKey: string;
	choices: Choice<T>[];
	default: T;
}

const buttons = <const T>(label: string, key: string, choices: Choice<T>[], defaultValue: T): Option<T> => ({
	kind: 'buttons',
	label,
	storageKey: `leadsheet-tool:${key}`,
	choices,
	default: defaultValue
});

const ON_OFF: Choice<boolean>[] = [
	{ value: true, label: 'On' },
	{ value: false, label: 'Off' }
];

const toggle = (label: string, key: string, defaultValue: boolean) => buttons(label, key, ON_OFF, defaultValue);

const slider = (label: string, key: string, values: number[], defaultValue: number): Option<number> => ({
	kind: 'slider',
	label,
	storageKey: `leadsheet-tool:${key}`,
	choices: values.map((value) => ({ value, label: String(value) })),
	default: defaultValue
});

const OPTIONS = {
	showFormGraph: toggle('Form graph', 'show-form-graph', false),
	colourDegrees: toggle('Degree colours', 'colour-degrees', true),
	showChordPalette: { ...toggle('Chord palette', 'show-chord-palette', true), inPanel: false },
	barsPerLine: slider('Bars per line', 'bars-per-line', [1, 2, 4], 2),
	theme: buttons(
		'Theme',
		'theme',
		[
			{ value: 'light', label: 'Light' },
			{ value: 'dark', label: 'Dark' },
			{ value: 'system', label: 'System' }
		],
		'system'
	)
};

export type ViewOption = keyof typeof OPTIONS;
type ValueOf<K extends ViewOption> = (typeof OPTIONS)[K]['default'];

function readStored(name: ViewOption): unknown {
	const option: Option<unknown> = OPTIONS[name];
	try {
		const stored = JSON.parse(localStorage.getItem(option.storageKey) ?? 'null');
		return option.choices.some((c) => c.value === stored) ? stored : option.default;
	} catch {
		return option.default;
	}
}

const names = Object.keys(OPTIONS) as ViewOption[];
const values = $state(Object.fromEntries(names.map((name) => [name, readStored(name)])));

/** The options the panel shows, each with its control description. */
export const VIEW_OPTIONS = names
	.map((name) => ({ name, ...(OPTIONS[name] as Option<ValueOf<ViewOption>>) }))
	.filter((option) => option.inPanel !== false);

export const viewOptions = {
	get<K extends ViewOption>(name: K): ValueOf<K> {
		return values[name] as ValueOf<K>;
	},
	set<K extends ViewOption>(name: K, value: ValueOf<K>) {
		values[name] = value;
		try {
			localStorage.setItem(OPTIONS[name].storageKey, JSON.stringify(value));
		} catch {
			// A view preference; losing it is harmless.
		}
	}
};
