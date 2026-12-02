import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Core tests import only from `src/core/*`, which has no `obsidian` or DOM
// dependency. The adapter / plugin / settings-tab tests import modules that
// reference `obsidian` at runtime; the real package ships types only, so it is
// aliased to a small stub, and the DOM is faked per test.
export default defineConfig({
	resolve: {
		alias: {
			obsidian: fileURLToPath(new URL("./tests/support/obsidian-stub.ts", import.meta.url)),
		},
	},
	test: {
		include: ["tests/**/*.test.ts"],
		environment: "node",
	},
});
