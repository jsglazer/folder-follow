import { describe, expect, it } from "vitest";
import { CSS_CLASS, ExplorerAdapter } from "../src/explorer-adapter";
import { makeApp, makeItem } from "./support/fake-explorer";

function setup(items: Record<string, ReturnType<typeof makeItem>>) {
	const fake = makeApp(items);
	return { ...fake, adapter: new ExplorerAdapter(fake.app as any) };
}

describe("ExplorerAdapter.applyHighlightClasses", () => {
	// Regression (audit 20261111, Medium): classes went on the `.nav-*` wrapper
	// (`el`), which the `.nav-*-title` selectors in styles.css never match.
	it("marks the title rows (selfEl), not the wrappers (el)", () => {
		const items = {
			A: makeItem("A", true),
			"A/B": makeItem("A/B", true),
			"A/B/note.md": makeItem("A/B/note.md", false),
		};
		const { adapter } = setup(items);
		adapter.applyHighlightClasses("A/B/note.md", ["A", "A/B"]);

		expect(items["A/B/note.md"].selfEl!.hasClass(CSS_CLASS.activeFile)).toBe(true);
		expect(items["A/B/note.md"].el!.hasClass(CSS_CLASS.activeFile)).toBe(false);
		for (const f of ["A", "A/B"] as const) {
			expect(items[f].selfEl!.hasClass(CSS_CLASS.hierarchy)).toBe(true);
			expect(items[f].el!.hasClass(CSS_CLASS.hierarchy)).toBe(false);
		}
	});

	it("the marked rows carry the classes styles.css selects on", () => {
		const items = { A: makeItem("A", true), "A/n.md": makeItem("A/n.md", false) };
		const { adapter } = setup(items);
		adapter.applyHighlightClasses("A/n.md", ["A"]);
		expect(items["A/n.md"].selfEl!.hasClass("nav-file-title")).toBe(true);
		expect(items.A.selfEl!.hasClass("nav-folder-title")).toBe(true);
	});

	it("falls back to el when an item has no selfEl", () => {
		const items = { "n.md": makeItem("n.md", false, { selfEl: false }) };
		const { adapter } = setup(items);
		adapter.applyHighlightClasses("n.md", []);
		expect(items["n.md"].el!.hasClass(CSS_CLASS.activeFile)).toBe(true);
	});

	it("clears the previous marks before applying new ones", () => {
		const items = {
			A: makeItem("A", true),
			"A/a.md": makeItem("A/a.md", false),
			B: makeItem("B", true),
			"B/b.md": makeItem("B/b.md", false),
		};
		const { adapter, all } = setup(items);
		adapter.applyHighlightClasses("A/a.md", ["A"]);
		adapter.applyHighlightClasses("B/b.md", ["B"]);
		expect(items["A/a.md"].selfEl!.hasClass(CSS_CLASS.activeFile)).toBe(false);
		expect(items.A.selfEl!.hasClass(CSS_CLASS.hierarchy)).toBe(false);
		adapter.clearHighlightClasses();
		expect(all().some((e) => e.hasClass(CSS_CLASS.activeFile) || e.hasClass(CSS_CLASS.hierarchy))).toBe(false);
	});
});

describe("ExplorerAdapter.getFolderPaths", () => {
	it("classifies folders by TFolder shape and by being a parent; never files or root", () => {
		const items = {
			"/": makeItem("/", true),
			A: makeItem("A", true),
			"A/B": makeItem("A/B", true),
			"A/B/n.md": makeItem("A/B/n.md", false),
			Empty: makeItem("Empty", true),
			"top.md": makeItem("top.md", false),
		};
		const { adapter } = setup(items);
		expect(adapter.getFolderPaths().sort()).toEqual(["A", "A/B", "Empty"]);
	});

	it("classifies a parent without TFolder shape, but only if the explorer knows it", () => {
		const items = { X: makeItem("X", false), "X/y.md": makeItem("X/y.md", false), "Ghost/z.md": makeItem("Ghost/z.md", false) };
		items.X.file = { path: "X" };
		const { adapter } = setup(items);
		expect(adapter.getFolderPaths()).toEqual(["X"]);
	});

	// Regression (audit 20261111, Medium): the old classifier was O(n²).
	it("scales linearly — 40k items classify quickly", () => {
		const items: Record<string, ReturnType<typeof makeItem>> = {};
		for (let f = 0; f < 2000; f++) {
			items[`F${f}`] = makeItem(`F${f}`, true);
			for (let n = 0; n < 19; n++) items[`F${f}/n${n}.md`] = makeItem(`F${f}/n${n}.md`, false);
		}
		const { adapter } = setup(items);
		const t0 = performance.now();
		const folders = adapter.getFolderPaths();
		const ms = performance.now() - t0;
		expect(folders).toHaveLength(2000);
		expect(ms).toBeLessThan(250);
	});

	it("returns [] when the explorer is not mounted", () => {
		const adapter = new ExplorerAdapter({ workspace: { getLeavesOfType: () => [] } } as any);
		expect(adapter.getFolderPaths()).toEqual([]);
	});
});

describe("ExplorerAdapter.applyActions", () => {
	it("only calls setCollapsed when the state actually changes", () => {
		const items = { A: makeItem("A", true), B: makeItem("B", true), C: makeItem("C", true) };
		items.B.collapsed = false;
		const { adapter } = setup(items);
		adapter.applyActions({ expand: ["A", "B", "Missing"], collapse: ["C"] });
		expect(items.A.calls).toEqual([false]);
		expect(items.B.calls).toEqual([]);
		expect(items.C.calls).toEqual([]);
	});
});
