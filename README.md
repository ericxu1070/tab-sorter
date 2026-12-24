# TabsForTabs

A browser extension that sorts tabs into named groups as they load. Pick what your tabs are mostly for, and it starts with groups that fit. Drag a tab to another group and its site goes there from then on. Select several tabs with Shift or Ctrl (Cmd on a Mac) and you can drag them together, or move them all from the popup.

- **Undo.** Take back a delete, a rename, a move, a drag it learned from, a new setup, an import, Sort all tabs now or Start over. A tab filed as it loads, or a drag that taught it nothing, leaves nothing to undo.
- **Private.** It makes no network requests. Your settings stay in your browser. See [PRIVACY.md](PRIVACY.md).
- **In your language.** It follows the browser's language, in 53 languages. The translations were made with AI, so corrections are welcome: each language is one file in `_locales`.
- **Yours.** Rename groups, switch them off, or make one from any site. Export your settings to a file and import them elsewhere.

## Install

It isn't in any store yet. Get a zip from the [website](https://ericxu1070.github.io/tab-sorter/) or build one, then unzip it.

- **Chromium browsers (version 123 or later):** open `chrome://extensions`, turn on Developer mode, choose Load unpacked and pick the unzipped folder.
- **Firefox 139 or later:** open `about:debugging#/runtime/this-firefox`, choose Load Temporary Add-on and pick `manifest.json`. Firefox removes it when it closes.

The browser has to offer tab groups to extensions. If yours doesn't, the popup says so and has a button to ask for support.

## Good to know

- **Undoing an older change** in Recent changes also undoes the ones above it. The last 10 changes are kept. Tabs you closed or moved since stay as they are. After a browser restart your settings still go back exactly. Renamed groups get their old names back and tabs are sorted by the rules, so single tabs may end up in a different place than before.
- **Ungrouping with the browser's own menu** or pulling a tab out by hand is respected: those tabs stay loose until they go to another site, you move them, or you press Sort all tabs now in Advanced settings. New tabs are still sorted, so a group can come back for them. To get rid of a group for good, use Delete in the popup. After a browser restart, loose tabs are sorted again as they load.
- **Two groups can't share a name.** If you type a name in the browser's own menu that another group already has, TabsForTabs keeps the old one on record until you give it a name of its own.
- **Private windows.** It only runs there if you allow it in the browser's extension settings. It sorts private tabs by the rules you have, and remembers nothing about them. From the popup you can move, rename or delete there, but not undo it.
- **Pinned tabs and split view** are never touched.

## Develop

There is no build step for working on it: load this folder as it is. `tests/run.sh` runs the tests (Linux, with node 22, Chromium and Firefox). `python3 build.py` writes the zips to `docs/downloads`. [AGENTS.md](AGENTS.md) says which file does what.

### Rebuild the packages

You need Linux or macOS and Python 3.12 or later, with nothing else to install.

1. `python3 update-sites.py` makes `sites.js` from a fixed commit of the public site list. This is the only generated file, and the only step that goes online.
2. `python3 build.py --out out` writes both zips to `out`. The same source always makes the same zips.

## License

[MIT](LICENSE). The site list comes from v2fly/domain-list-community, also MIT: see [THIRD_PARTY.md](THIRD_PARTY.md).
