# Folder Follow

[![GitHub release](https://img.shields.io/github/v/release/jsglazer/folder-follow?logo=github)](https://github.com/jsglazer/folder-follow/releases) [![License](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/jsglazer/folder-follow/blob/main/LICENSE) [![Made with Claude](https://img.shields.io/badge/Made_with-Claude-D97756?logo=anthropic)](https://claude.ai) [![CI](https://github.com/jsglazer/folder-follow/actions/workflows/ci.yml/badge.svg)](https://github.com/jsglazer/folder-follow/actions/workflows/ci.yml) [![CodeQL](https://github.com/jsglazer/folder-follow/actions/workflows/codeql.yml/badge.svg)](https://github.com/jsglazer/folder-follow/actions/workflows/codeql.yml) [![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/jsglazer/folder-follow/badge)](https://securityscorecards.dev/viewer/?uri=github.com/jsglazer/folder-follow)

An Obsidian plugin that keeps the file explorer following the note you are in. When you switch notes, it expands the path to the new note, collapses the folders you are no longer in, and scrolls the note's row to the middle of the explorer. It can also give the active note a background colour and highlight the chain of folders above it, so in a deep vault you can always see where you are.

Works on **macOS, Windows, Linux, iOS and Android** (`isDesktopOnly: false`). Requires Obsidian 1.5.12 or later.

## What happens on a note switch

Each time a note opens, Folder Follow:

1. **Expands the active path.** Every folder from the vault root down to the note is opened.
2. **Collapses what you left.** Depending on the collapse strategy, it either collapses every folder off the active path, or only the branch you just navigated away from. Folders you have excluded are never collapsed.
3. **Centres the note.** The note's row is scrolled to the middle of the explorer, shifted up or down by the vertical offset you set.
4. **Highlights the note and its folders** — if either styling option is on.

Rapid switches (cycling through tabs, stepping through search results) are coalesced by a short debounce so the explorer does not thrash. Expanding and collapsing go through the explorer's own collapse method, never synthetic clicks, and a folder is only touched when its state actually needs to change. Switching notes never writes to the vault.

## Command

| Command | Result |
| --- | --- |
| **Toggle folder-follow** | Turns all follow behaviour on or off without disabling the plugin. Turning it off clears the highlights; turning it on applies them to the current note at once. |

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| Enable folder-follow | On | Master switch. Same as the command, but sets exactly the value shown. |
| Auto-collapse on note switch | On | Collapse inactive folder branches when you open a note. |
| Collapse strategy | Collapse everything off-path | Or **Collapse previously active branch only**, which leaves other folders you opened by hand alone. |
| Excluded folders | — | One path per line. These folders and everything under them are never auto-collapsed. |
| Debounce (ms) | 50 | Quiet period (0–2000 ms) before a note switch is acted on. A new value takes effect as soon as it is saved — no reload needed. |
| Center active file | On | Scroll the active note toward the middle of the explorer. |
| Vertical offset | 0 | −10 to +10, in rows. Negative moves the centred position up, positive moves it down. |
| Highlight active background | Off | Give the active note's row a background colour. |
| Active background — light / dark theme | `#e6f0ff` / `#22344d` | The colour used in each theme. |
| Highlight folder hierarchy | Off | Colour and embolden every folder row from the active note up to the root. |
| Hierarchy color — light / dark theme | `#1f6feb` / `#58a6ff` | The colour used in each theme. |

The two text fields (**Excluded folders** and **Debounce**) save once you pause typing for half a second, and any pending change is saved when the settings tab closes. Toggles, the dropdown, the slider and the colour pickers save immediately.

**Styling notes.** Colours are written as CSS custom properties on `:root` and picked per theme by `styles.css`; the plugin never writes inline styles on explorer rows. The highlight classes `ff-active-file` and `ff-hierarchy` go on the row itself (`.nav-file-title` / `.nav-folder-title`), and the rules are gated by body classes (`ff-bg-enabled`, `ff-hierarchy-enabled`) so they apply only while the option is on. A theme, CSS snippet or other explorer-styling plugin with more specific rules can override the colours; you can also target these classes from your own snippet.

## Install

Folder Follow is not in the community plugin directory. To install it by hand, download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/jsglazer/folder-follow/releases/latest) into `<your vault>/.obsidian/plugins/folder-follow/`, then reload Obsidian and enable **Folder Follow** under **Settings → Community plugins**.

## Build from source

```bash
npm ci
npm run build   # type-check with tsc, then bundle to main.js with esbuild
npm test        # vitest, fully headless
npm run dev     # esbuild in watch mode
```

Copy `main.js`, `manifest.json` and `styles.css` into a vault's plugin folder to try a build.

## How it is put together

| Module | Role |
| --- | --- |
| `src/core/paths.ts` | Pure logic: which folders to expand and collapse for a given note, strategy and exclusion list. |
| `src/core/scroll.ts` | Pure maths: the `scrollTop` that centres a row with a given offset, clamped to the scroll range. |
| `src/core/settings.ts` | Defaults, a defensive parser for `data.json`, and the CSS-variable builder. |
| `src/explorer-adapter.ts` | The **only** module that touches Obsidian's undocumented file-explorer internals (`fileItems`, `setCollapsed`, row elements) or the DOM. If a future Obsidian release changes that shape, this is the one file to fix. |
| `src/main.ts` | Event wiring: listens for note switches, asks the core what to do and the adapter to do it, and cancels any pending work when the plugin unloads. |
| `src/settingsTab.ts` | The settings UI — the only code that writes `data.json`. |

The `src/core/*` modules import nothing from Obsidian. The tests cover them directly, and they cover the adapter, the plugin lifecycle and the settings tab against a small runtime stub of the `obsidian` module (aliased in `vitest.config.ts`) and a fake file-explorer view.

## License

[MIT](LICENSE) © Josh Glazer
