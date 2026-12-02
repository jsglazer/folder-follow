import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import FolderFollowPlugin from "../src/main";
import { FolderFollowSettingTab, TEXT_SAVE_DELAY_MS } from "../src/settingsTab";
import { recordInto } from "./support/obsidian-stub";
import { installDomGlobals, makeApp } from "./support/fake-explorer";

async function setup() {
	const fake = makeApp({});
	const plugin = new FolderFollowPlugin(fake.app as any, {} as any);
	await plugin.onload();
	const tab = new FolderFollowSettingTab(fake.app as any, plugin);
	recordInto(tab as any);
	tab.display();
	const control = (name: string) => (tab as any).controls.get(name);
	const saves = () => (plugin as any).saved.length as number;
	return { plugin, tab, control, saves };
}

beforeEach(() => {
	vi.useFakeTimers();
	installDomGlobals();
});
afterEach(() => vi.useRealTimers());

describe("settings tab master toggle", () => {
	// Regression (audit 20261111, Low): the toggle ignored its value and flipped,
	// so a stale UI (command fired while the tab was open) inverted the setting.
	it("sets the toggle's value rather than flipping", async () => {
		const { plugin, control } = await setup();
		await control("Enable folder-follow").handler(true);
		expect(plugin.settings.enabled).toBe(true);
		await control("Enable folder-follow").handler(false);
		await control("Enable folder-follow").handler(false);
		expect(plugin.settings.enabled).toBe(false);
	});
});

describe("settings tab text inputs", () => {
	// Regression (audit 20261111, Low): every keystroke wrote data.json.
	it("coalesces keystrokes in Excluded folders into one save", async () => {
		const { plugin, control, saves } = await setup();
		const typed = ["T", "Te", "Tem", "Temp", "Templates"];
		for (const v of typed) await control("Excluded folders").handler(v);
		expect(plugin.settings.excludedFolders).toEqual(["Templates"]);
		expect(saves()).toBe(0);
		vi.advanceTimersByTime(TEXT_SAVE_DELAY_MS + 1);
		expect(saves()).toBe(1);
	});

	it("coalesces keystrokes in Debounce (ms) and applies the new interval", async () => {
		const { plugin, control, saves } = await setup();
		for (const v of ["2", "20", "200"]) await control("Debounce (ms)").handler(v);
		expect(saves()).toBe(0);
		vi.advanceTimersByTime(TEXT_SAVE_DELAY_MS + 1);
		await Promise.resolve();
		expect(saves()).toBe(1);
		expect(plugin.settings.debounceMs).toBe(200);
		expect((plugin as any).handleSwitchMs).toBe(200);
	});

	it("flushes a pending text save when the tab closes", async () => {
		const { control, tab, saves } = await setup();
		await control("Excluded folders").handler("Daily");
		tab.hide();
		expect(saves()).toBe(1);
		vi.advanceTimersByTime(TEXT_SAVE_DELAY_MS * 2);
		expect(saves()).toBe(1);
	});

	it("toggles still save immediately", async () => {
		const { control, saves } = await setup();
		await control("Center active file").handler(false);
		expect(saves()).toBe(1);
	});
});
