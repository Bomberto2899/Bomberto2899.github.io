import { STYLES, type StyleName } from '../playback/styles';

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

/** Options shown by their own control elsewhere rather than in the panel. */
const elsewhere = <T>(option: Option<T>): Option<T> => ({ ...option, inPanel: false });

const range = (from: number, to: number, step: number) =>
	Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

const OPTIONS = {
	showFormGraph: toggle('Form graph', 'show-form-graph', false),
	colourDegrees: toggle('Degree colours', 'colour-degrees', true),
	showChordPalette: elsewhere(toggle('Chord palette', 'show-chord-palette', true)),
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
	),
	playStyle: elsewhere(
		buttons(
			'Style',
			'play-style',
			(Object.keys(STYLES) as StyleName[]).map((value) => ({ value, label: STYLES[value].label })),
			'swing'
		)
	),
	tempo: elsewhere(slider('Tempo', 'tempo', range(40, 260, 5), 120)),
	bass: elsewhere(toggle('Bass', 'bass', true)),
	drums: elsewhere(toggle('Drums', 'drums', true)),
	loop: elsewhere(toggle('Loop', 'loop', true))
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

/** An option's control description, for showing it with a ChoiceControl. */
export function optionControl<K extends ViewOption>(name: K) {
	return { name, ...(OPTIONS[name] as Option<ValueOf<K>>) };
}

/** The options the panel shows. */
export const VIEW_OPTIONS = names.map(optionControl).filter((option) => option.inPanel !== false);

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
