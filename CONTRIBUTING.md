# Contributing to TabsForTabs

Found a bug or have an idea? [Open an issue](https://github.com/ericxu1070/tab-sorter/issues/new/choose). For code or translations, send a pull request.

## Run it from source

There is no build step. In a Chromium browser, open `chrome://extensions`, turn on Developer mode, choose Load unpacked and pick the `extension` folder. Reload the card after each change.

## Layout

| Folder | What is in it |
|---|---|
| `extension/` | The extension, exactly as the browser loads it |
| `extension/_locales/` | Every word people see, one file for each language |
| `docs/` | The website, served by GitHub Pages, and the zips it offers |
| `scripts/` | Builds the zips, the site list and the icons |
| `tests/` | The tests |

In `extension/`, `sort.js` moves tabs, learns and undoes. `rules.js` decides which site goes in which group.

## Test

`tests/run.sh` runs the tests in throwaway browser profiles. It takes about a minute and needs Linux, Node 22 or later, Python 3.12 or later, `unzip`, Chromium and Firefox. Set `CHROMIUM` or `FIREFOX` to the browser's path if it isn't at `/usr/lib/chromium/chromium` or `/usr/bin/firefox`.

## Translations

Edit `extension/_locales/<language>/messages.json`, then run `node tests/languages.mjs <language>`, for example `de`. It checks for missing messages, plural forms and lengths. New text goes in `en` first, then in every language.

## Build

You need Linux or macOS and Python 3.12 or later, with nothing else to install.

1. `python3 scripts/update-sites.py` makes `extension/sites.js` from a fixed commit of the public site list. Don't edit that file by hand. This is the only step that goes online.
2. `python3 scripts/build.py --out out` writes the zips to `out`. The same source always makes the same zips. Without `--out`, it updates the ones the website offers.

## Rules worth knowing

- The extension makes no network requests.
- Nothing about a private window may reach storage. `tests/private.mjs` checks it.
- Feedback links never contain sites, tab titles or group names.
