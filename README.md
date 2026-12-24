<div align="center">

<img src="extension/icons/icon.svg" alt="" width="96" height="96">

# TabsForTabs

**Your tabs sort themselves into groups.**

A free, private browser extension for Chromium browsers and Firefox.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
![Manifest V3](https://img.shields.io/badge/manifest-V3-blue)
![Chromium 123+](https://img.shields.io/badge/Chromium-123%2B-blue)
![Firefox 139+](https://img.shields.io/badge/Firefox-139%2B-blue)

[Website](https://ericxu1070.github.io/tab-sorter/) · [Install](#install) · [Contributing](CONTRIBUTING.md) · [Privacy](PRIVACY.md) · [Send feedback](https://github.com/ericxu1070/tab-sorter/issues/new?template=feedback.yml)

<picture>
  <source srcset="docs/media/tabs-dark.png" media="(prefers-color-scheme: dark)">
  <img src="docs/media/tabs-light.png" width="800" alt="A browser window with its tabs sorted into named, colored groups.">
</picture>

</div>

Pick what your tabs are mostly for, and TabsForTabs starts with groups that fit. New tabs are sorted as they load. Drag a tab to another group and its site goes there from then on.

## Features

- **Learns from you.** Drag one tab, or select several with Shift or Ctrl (Cmd on a Mac) and move them together.
- **Undo.** Take back a delete, a rename, a move, a new setup, an import and more. The last 10 changes are kept.
- **Private.** It makes no network requests, and your settings stay in your browser.
- **Yours.** Rename groups, switch them off, or make one from any site. Export your settings to a file and import them elsewhere.
- **In your language.** It follows the browser's language, in 53 languages.

<div align="center">
<picture>
  <source srcset="docs/media/popup-dark.png" media="(prefers-color-scheme: dark)">
  <img src="docs/media/popup-light.png" width="300" alt="The TabsForTabs popup. It can make the current site a group or move it to one.">
</picture>
</div>

## Install

TabsForTabs isn't in any store yet. Download a zip and unzip it:

| Browser | Download | Then |
|---|---|---|
| Chromium browsers, version 123 or later | [Chromium zip](https://ericxu1070.github.io/tab-sorter/downloads/tab-sorter-chromium.zip) | Open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and pick the unzipped folder. |
| Firefox 139 or later | [Firefox zip](https://ericxu1070.github.io/tab-sorter/downloads/tab-sorter-firefox.zip) | Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and pick `manifest.json`. Firefox removes it when it closes. |

The browser has to offer tab groups to extensions. If yours doesn't, the popup says so and has a button to ask for support.

## Good to know

<details>
<summary><b>Undoing an older change</b></summary>

Undoing a step in Recent changes also undoes the ones above it. Tabs you closed or moved since stay as they are. A tab filed as it loads, or a drag that taught it nothing, leaves nothing to undo.

After a browser restart your settings still go back exactly. Renamed groups get their old names back and tabs are sorted by the rules, so single tabs may end up in a different place than before.
</details>

<details>
<summary><b>Ungrouping tabs by hand</b></summary>

If you ungroup with the browser's own menu or pull a tab out, those tabs stay loose until they go to another site, you move them, or you press Sort all tabs now in Advanced settings. New tabs are still sorted, so a group can come back for them. To get rid of a group for good, use Delete in the popup. After a browser restart, loose tabs are sorted again as they load.
</details>

<details>
<summary><b>Two groups with the same name</b></summary>

Two groups can't share a name. If you type a name in the browser's own menu that another group already has, TabsForTabs keeps the old one on record until you give it a name of its own.
</details>

<details>
<summary><b>Private windows, pinned tabs and split view</b></summary>

It only runs in private windows if you allow it in the browser's extension settings. It sorts private tabs by the rules you have, and remembers nothing about them. From the popup you can move, rename or delete there, but not undo it.

Pinned tabs and split view are never touched.
</details>

## Contributing

Bug reports, translation fixes and code are welcome. The translations were made with AI, so corrections from native speakers help a lot. [CONTRIBUTING.md](CONTRIBUTING.md) covers loading the extension from source, the tests and the build.

## License

[MIT](LICENSE). The site list comes from [v2fly/domain-list-community](https://github.com/v2fly/domain-list-community), also MIT: see [THIRD_PARTY.md](THIRD_PARTY.md).
