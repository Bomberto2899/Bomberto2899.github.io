/** On/off view preferences, remembered in localStorage. Add one here and it gets a toggle in the panel. */
const FLAGS = {
	showFormGraph: { label: 'Form graph', storageKey: 'leadsheet-tool:show-form-graph', default: false },
	colourDegrees: { label: 'Degree colours', storageKey: 'leadsheet-tool:colour-degrees', default: true }
};

export type ViewFlag = keyof typeof FLAGS;

function readStoredFlag(flag: ViewFlag): boolean {
	try {
		const stored = localStorage.getItem(FLAGS[flag].storageKey);
		return stored === null ? FLAGS[flag].default : stored === 'true';
	} catch {
		return FLAGS[flag].default;
	}
}

const values = $state(
	Object.fromEntries(Object.keys(FLAGS).map((flag) => [flag, readStoredFlag(flag as ViewFlag)])) as Record<
		ViewFlag,
		boolean
	>
);

export const VIEW_FLAGS = (Object.keys(FLAGS) as ViewFlag[]).map((flag) => ({ flag, label: FLAGS[flag].label }));

export const viewOptions = {
	get(flag: ViewFlag): boolean {
		return values[flag];
	},
	set(flag: ViewFlag, value: boolean) {
		values[flag] = value;
		try {
			localStorage.setItem(FLAGS[flag].storageKey, String(value));
		} catch {
			// A view preference; losing it is harmless.
		}
	}
};
