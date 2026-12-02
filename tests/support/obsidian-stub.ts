/**
 * Minimal runtime stand-in for the `obsidian` module (which ships types only),
 * aliased in `vitest.config.ts`. It implements just what `src/main.ts`,
 * `src/settingsTab.ts` and `src/explorer-adapter.ts` touch at runtime.
 */

export interface Debouncer<T extends unknown[], V> {
	(...args: [...T]): this;
	cancel(): this;
	run(): V | void;
}

/** Same contract as Obsidian's `debounce`: trailing call, `cancel()`, `run()` flushes a pending call. */
export function debounce<T extends unknown[], V>(
	cb: (...args: [...T]) => V,
	timeout = 0,
	resetTimer = false,
): Debouncer<T, V> {
	let timer: ReturnType<typeof setTimeout> | null = null;
	let pending: T | null = null;
	const fire = (): V | void => {
		if (timer !== null) clearTimeout(timer);
		timer = null;
		if (!pending) return;
		const args = pending;
		pending = null;
		return cb(...args);
	};
	const d = ((...args: T) => {
		pending = args;
		if (timer !== null && !resetTimer) return d;
		if (timer !== null) clearTimeout(timer);
		timer = setTimeout(fire, timeout);
		return d;
	}) as Debouncer<T, V>;
	d.cancel = () => {
		if (timer !== null) clearTimeout(timer);
		timer = null;
		pending = null;
		return d;
	};
	d.run = fire;
	return d;
}

export class Notice {
	static messages: string[] = [];
	constructor(message: string) {
		Notice.messages.push(message);
	}
}

export class TFile {
	constructor(public path: string) {}
}

export class Plugin {
	saved: unknown[] = [];
	data: unknown = undefined;
	constructor(
		public app: any,
		public manifest: unknown = {},
	) {}
	async loadData(): Promise<unknown> {
		return this.data;
	}
	async saveData(data: unknown): Promise<void> {
		this.saved.push(JSON.parse(JSON.stringify(data)));
	}
	registerEvent(): void {}
	addSettingTab(): void {}
	addCommand(): void {}
}

/** Records each control's `onChange` handler under the setting's name. */
export class FakeControl {
	handler: ((v: any) => unknown) | null = null;
	setValue(): this {
		return this;
	}
	setPlaceholder(): this {
		return this;
	}
	setLimits(): this {
		return this;
	}
	setDynamicTooltip(): this {
		return this;
	}
	addOption(): this {
		return this;
	}
	onChange(cb: (v: any) => unknown): this {
		this.handler = cb;
		return this;
	}
}

export class PluginSettingTab {
	containerEl = { empty: () => undefined };
	controls = new Map<string, FakeControl>();
	constructor(
		public app: unknown,
		public plugin: unknown,
	) {}
	hide(): void {}
}

let currentTab: PluginSettingTab | null = null;
/** Tests call this before `display()` so `Setting` knows where to record controls. */
export function recordInto(tab: PluginSettingTab): void {
	currentTab = tab;
}

export class Setting {
	private name = "";
	constructor(_containerEl: unknown) {}
	setName(name: string): this {
		this.name = name;
		return this;
	}
	setDesc(): this {
		return this;
	}
	setHeading(): this {
		return this;
	}
	private add(cb: (c: FakeControl) => unknown): this {
		const c = new FakeControl();
		cb(c);
		currentTab?.controls.set(this.name, c);
		return this;
	}
	addToggle(cb: (c: any) => unknown): this {
		return this.add(cb);
	}
	addText(cb: (c: any) => unknown): this {
		return this.add(cb);
	}
	addTextArea(cb: (c: any) => unknown): this {
		return this.add(cb);
	}
	addDropdown(cb: (c: any) => unknown): this {
		return this.add(cb);
	}
	addSlider(cb: (c: any) => unknown): this {
		return this.add(cb);
	}
	addColorPicker(cb: (c: any) => unknown): this {
		return this.add(cb);
	}
}
