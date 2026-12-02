/**
 * A fake file-explorer view shaped like Obsidian's internal one: each item has
 * an `el` wrapper (`.nav-file` / `.nav-folder`) and a `selfEl` title row
 * (`.nav-file-title` / `.nav-folder-title`), plus `collapsed` / `setCollapsed`.
 */

export class FakeEl {
	classes: Set<string>;
	constructor(base: string) {
		this.classes = new Set(base.split(" "));
	}
	addClass(c: string): void {
		this.classes.add(c);
	}
	removeClass(c: string): void {
		this.classes.delete(c);
	}
	toggleClass(c: string, on: boolean): void {
		if (on) this.classes.add(c);
		else this.classes.delete(c);
	}
	hasClass(c: string): boolean {
		return this.classes.has(c);
	}
}

export interface FakeItem {
	collapsed: boolean;
	setCollapsed: (v: boolean) => void;
	el?: FakeEl;
	selfEl?: FakeEl;
	file: { path: string; children?: unknown[] };
	calls: boolean[];
}

export function makeItem(path: string, folder: boolean, opts: { selfEl?: boolean } = {}): FakeItem {
	const item: FakeItem = {
		collapsed: folder,
		calls: [],
		setCollapsed(v: boolean) {
			item.calls.push(v);
			item.collapsed = v;
		},
		el: new FakeEl(folder ? "tree-item nav-folder" : "tree-item nav-file"),
		selfEl:
			opts.selfEl === false
				? undefined
				: new FakeEl(folder ? "tree-item-self nav-folder-title" : "tree-item-self nav-file-title"),
		file: folder ? { path, children: [] } : { path },
	};
	return item;
}

export function makeApp(items: Record<string, FakeItem>) {
	const all = (): FakeEl[] =>
		Object.values(items).flatMap((i) => [i.el, i.selfEl].filter((e): e is FakeEl => !!e));
	const view = {
		fileItems: items,
		containerEl: {
			querySelector: () => null,
			querySelectorAll: (sel: string) => {
				const wanted = sel.split(",").map((s) => s.trim().replace(/^\./, ""));
				return all().filter((e) => wanted.some((w) => e.hasClass(w)));
			},
		},
	};
	const handlers: Record<string, (arg: unknown) => void> = {};
	const app = {
		workspace: {
			getLeavesOfType: () => [{ view }],
			on: (name: string, cb: (arg: unknown) => void) => {
				handlers[name] = cb;
				return { name };
			},
			onLayoutReady: (cb: () => void) => cb(),
			getActiveFile: () => null,
		},
	};
	return { app, view, handlers, all };
}

/** Install a minimal `document` / rAF on globalThis for code paths that style the page. */
export function installDomGlobals() {
	const frames = new Map<number, () => void>();
	let next = 1;
	const g = globalThis as any;
	g.document = {
		documentElement: { style: { setProperty() {}, removeProperty() {} } },
		body: new FakeEl("theme-light"),
	};
	g.requestAnimationFrame = (cb: () => void) => {
		const id = next++;
		frames.set(id, cb);
		return id;
	};
	g.cancelAnimationFrame = (id: number) => frames.delete(id);
	return {
		frames,
		flushFrames() {
			const cbs = [...frames.values()];
			frames.clear();
			cbs.forEach((cb) => cb());
		},
	};
}
