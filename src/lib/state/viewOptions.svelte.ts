/** View preferences, remembered in localStorage. Add one here and the panel shows a control for it. */

interface ToggleOption {
	kind: 'toggle';
	label: string;
	storageKey: string;
	default: boolean;
}

interface SliderOption {
	kind: 'slider';
	label: string;
	storageKey: string;
	choices: number[];
	default: number;
}

const toggle = (label: string, key: string, defaultValue: boolean): ToggleOption => ({
	kind: 'toggle',
	label,
	storageKey: `leadsheet-tool:${key}`,
	default: defaultValue
});

const slider = (label: string, key: string, choices: number[], defaultValue: number): SliderOption => ({
	kind: 'slider',
	label,
	storageKey: `leadsheet-tool:${key}`,
	choices,
	default: defaultValue
});

const OPTIONS = {
	showFormGraph: toggle('Form graph', 'show-form-graph', false),
	colourDegrees: toggle('Degree colours', 'colour-degrees', true),
	showChordPalette: toggle('Chord palette', 'show-chord-palette', true),
	barsPerLine: slider('Bars per line', 'bars-per-line', [1, 2, 4], 2)
};

export type ViewOption = keyof typeof OPTIONS;
type ValueOf<K extends ViewOption> = (typeof OPTIONS)[K]['default'];

function isValid(option: ToggleOption | SliderOption, value: unknown): boolean {
	return option.kind === 'toggle' ? typeof value === 'boolean' : option.choices.includes(value as number);
}

function readStored(name: ViewOption): boolean | number {
	const option = OPTIONS[name];
	try {
		const stored = JSON.parse(localStorage.getItem(option.storageKey) ?? 'null');
		return isValid(option, stored) ? stored : option.default;
	} catch {
		return option.default;
	}
}

const names = Object.keys(OPTIONS) as ViewOption[];
const values = $state(Object.fromEntries(names.map((name) => [name, readStored(name)])));

/** Every option with its control description, for the panel. */
export const VIEW_OPTIONS = names.map((name) => ({ name, ...OPTIONS[name] }));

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
