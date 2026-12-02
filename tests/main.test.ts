import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import FolderFollowPlugin from "../src/main";
import { CSS_CLASS } from "../src/explorer-adapter";
import { installDomGlobals, makeApp, makeItem } from "./support/fake-explorer";

async function loadPlugin(data: Record<string, unknown> = {}) {
	const items = {
		A: makeItem("A", true),
		"A/a.md": makeItem("A/a.md", false),
		B: makeItem("B", true),
		"B/b.md": makeItem("B/b.md", false),
	};
	const fake = makeApp(items);
	const plugin = new FolderFollowPlugin(fake.app as any, {} as any);
	(plugin as any).data = data;
	await plugin.onload();
	const open = (path: string) => fake.handlers["file-open"]({ path });
	const isActive = (path: keyof typeof items) => items[path].selfEl!.hasClass(CSS_CLASS.activeFile);
	return { plugin, items, open, isActive };
}

let dom: ReturnType<typeof installDomGlobals>;
beforeEach(() => {
	vi.useFakeTimers();
	dom = installDomGlobals();
});
afterEach(() => {
	vi.useRealTimers();
});

describe("FolderFollowPlugin lifecycle", () => {
	it("handles a note switch after the debounce interval", async () => {
		const { open, isActive } = await loadPlugin();
		open("A/a.md");
		expect(isActive("A/a.md")).toBe(false);
		vi.advanceTimersByTime(60);
		expect(isActive("A/a.md")).toBe(true);
	});

	// Regression (audit 20261111, Low): a switch queued just before unload fired afterwards.
	it("onunload cancels a pending debounced switch", async () => {
		const { plugin, open } = await loadPlugin();
		const spy = vi.spyOn((plugin as any).adapter, "applyHighlightClasses");
		open("A/a.md");
		plugin.onunload();
		vi.advanceTimersByTime(5000);
		expect(spy).not.toHaveBeenCalled();
	});

	it("onunload cancels a pending centering frame", async () => {
		const { plugin, open } = await loadPlugin();
		open("A/a.md");
		vi.advanceTimersByTime(60);
		expect(dom.frames.size).toBe(1);
		plugin.onunload();
		expect(dom.frames.size).toBe(0);
	});

	it("a centering frame that still runs after unload does nothing", async () => {
		const { plugin, open } = await loadPlugin();
		open("A/a.md");
		vi.advanceTimersByTime(60);
		const [cb] = [...dom.frames.values()];
		plugin.onunload();
		const spy = vi.spyOn((plugin as any).adapter, "getActiveItemMetrics");
		cb();
		expect(spy).not.toHaveBeenCalled();
	});

	it("rapid switches keep only one centering frame queued", async () => {
		const { open } = await loadPlugin({ debounceMs: 0 });
		open("A/a.md");
		vi.advanceTimersByTime(1);
		open("B/b.md");
		vi.advanceTimersByTime(1);
		expect(dom.frames.size).toBe(1);
	});
});

describe("debounceMs changes", () => {
	// Regression (audit 20261111, Low): the debouncer kept its load-time interval.
	it("takes effect on save without a reload", async () => {
		const { plugin, open, isActive } = await loadPlugin();
		plugin.settings.debounceMs = 1000;
		await plugin.saveSettings();
		open("A/a.md");
		vi.advanceTimersByTime(100);
		expect(isActive("A/a.md")).toBe(false);
		vi.advanceTimersByTime(1000);
		expect(isActive("A/a.md")).toBe(true);
	});

	it("does not rebuild the debouncer when the interval is unchanged", async () => {
		const { plugin } = await loadPlugin();
		const before = (plugin as any).handleSwitch;
		await plugin.saveSettings();
		expect((plugin as any).handleSwitch).toBe(before);
	});
});

describe("master switch", () => {
	// Regression (audit 20261111, Low): the settings toggle flipped instead of setting.
	it("setEnabled sets an explicit value and is idempotent", async () => {
		const { plugin } = await loadPlugin();
		expect(plugin.settings.enabled).toBe(true);
		await plugin.setEnabled(true);
		expect(plugin.settings.enabled).toBe(true);
		await plugin.setEnabled(false);
		await plugin.setEnabled(false);
		expect(plugin.settings.enabled).toBe(false);
	});

	it("toggleEnabled (command) still flips", async () => {
		const { plugin } = await loadPlugin();
		await plugin.toggleEnabled();
		expect(plugin.settings.enabled).toBe(false);
		await plugin.toggleEnabled();
		expect(plugin.settings.enabled).toBe(true);
	});
});
