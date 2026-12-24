# Firefox Add-ons listing

Paste-ready text for a listed submission of Tab Sorter 2.1 on addons.mozilla.org (AMO). The rules behind it are in [audit.md](audit.md).

Lines marked **CONFIRM** need a check before submitting. Mozilla published a post about a new Developer Hub on November 20, 2026, and its contents could not be read, so form labels and order may differ from the ones here.

## Before pasting

1. Make the "Fix first" changes in `audit.md`. The privacy policy and reviewer notes below describe the extension after them.
2. Run `tests/run.sh`, build the final package, and run `addons-linter` on it again.

## Add-on file

| Field | Value |
|---|---|
| Distribution | On this site (listed) |
| File | `tab-sorter-firefox.zip`, from `python3 build.py --out DIR` |
| Add-on ID | `tab-sorter@ericxu1070` (already in the manifest; keep it for every later version) |
| Version | `2.1` |

## Compatibility

| Field | Value |
|---|---|
| Firefox for desktop | Yes, 139.0 and later |
| Firefox for Android | No. Leave it unticked. |

Tested with Firefox 162 on Linux only. Version 139 has not been run.

## Source code question

Does the add-on need a source code submission? **Yes.**

`sites.js` is written by a script, `update-sites.py`. Nothing else is generated, minified or bundled. Upload a zip of the folder made by `python3 build.py --source DIR`, from the same commit as the package. The export was 18 MB on December 24, 2026; the limit is 200 MB.

## Name

```
Tab Sorter
```

**CONFIRM:** AMO already lists at least two add-ons called "Tab Sorter". The address `tab-sorter` is taken, so AMO will need a different one. To tell this one apart, use this name in the listing and the manifest:

```
Tab Sorter: Named Tab Groups
```

## Address (slug)

```
tab-sorter-groups
```

**CONFIRM:** availability was not checked.

## Summary

91 characters. The limit is 250. It matches `description` in the manifest.

```
Sorts tabs into named groups as they load, and learns when you drag a tab to another group.
```

## Description

```
Tab Sorter puts your tabs into named tab groups as they load.

When you install it, a setup page asks what your tabs are mostly for, such as school, work or everyday browsing. It suggests groups that fit, and you choose which ones to use. Nothing moves until you finish setup.

What it does
- Sorts tabs into groups such as Mail & Calendar, Docs, Reading and Shopping, using a list of known sites that ships inside the extension.
- Learns from you. Drag a tab to another group and its site goes there from then on. On sites with many topics, it learns one part of the site, such as a subreddit, or moves only that tab.
- Gives a site its own group when you have two or more tabs from it. You can turn this off.
- Lets you make, rename and delete groups from the toolbar button. Deleting a group keeps its tabs open.
- Moves several selected tabs together, from the toolbar button or by dragging them.
- Keeps your last 10 changes so you can undo them.
- Exports your settings to a file and imports them again.

What it leaves alone
- Pinned tabs and tabs in split view.
- Tabs you took out of a group. They stay out until they go to another site, you move them, you sort all tabs, or the browser restarts.

Privacy
- It has no server, no account, no analytics and no ads.
- It reads the address and title of your tabs to sort them. It doesn't read what is on the pages.
- Your settings are saved in your browser and are not synced.
- It runs in private windows only if you allow it, and it saves nothing about private tabs.
- "Send feedback" and "Ask for support" open a GitHub page. Until you click one, the extension sends nothing.

Permissions
- Access browser tabs: to see each tab's address and title, and to move it.
- View and manage tab groups: to make, name and color groups.
- Storage: to remember your settings.

It needs Firefox 139 or later on a computer. It doesn't work in Firefox for Android.

Tab Sorter is open source under the MIT License. The list of known sites comes from v2fly/domain-list-community, also under the MIT License.
```

- **CONFIRM:** compare the permission wording with Firefox's own install prompt.

## Categories

- Firefox: **Tabs** (API slug `tabs`). Up to two are allowed; one is enough.
- Firefox for Android: none.

## Tags

AMO offers its own list of tags, which could not be read. Choose the ones that exist from: `tab groups`, `tabs`, `tab manager`, `productivity`, `organization`. Skip any that aren't offered.

## Other options

| Field | Value |
|---|---|
| Experimental | Leave unticked |
| Requires payment, non-free services or extra hardware | Leave unticked |
| Default language | English (US) |
| Contributions URL | Leave empty |

## License

**MIT License** (API slug `MIT`). It matches `LICENSE`.

## Links

| Field | Value |
|---|---|
| Homepage | `https://ericxu1070.github.io/tab-sorter/` |
| Support website | `https://github.com/ericxu1070/tab-sorter/issues` |
| Support email | The account owner's choice. It is shown publicly, so use one meant for that. |

**CONFIRM:** both links open for someone who is signed out.

## Privacy policy

A policy hosted on AMO is optional for an add-on that sends no data; a link from the listing is recommended. The policy page is `https://ericxu1070.github.io/tab-sorter/privacy.html`. Text for the AMO field:

```
Tab Sorter has no server, no account, no analytics and no ads. It makes no network requests of its own. It opens a web page only when you click a link or button for one.

What it reads
The address and title of your open tabs, to decide which group each one belongs in. It doesn't read what is on the pages.

What it saves in your browser
- Your settings: the groups you chose, renamed or switched off, and whether repeat sites get a group.
- Sites you taught it. Usually only the site, like nytimes.com. On sites that hold many topics it also keeps the start of the path, like a GitHub repository, a subreddit or the id of one document. For files on your computer it keeps the folder's path.
- Your last 10 changes, for undo: a short description, the time, your settings before the change, and which tabs were in which group, with the group's name and color. Tabs are kept as numbers, without addresses or titles, except the site of any tab you had taken out of a group.
- Until the browser closes: the same numbers for all open tabs and groups, and the groups' names.
- The order of your open tabs, as numbers, and a random number for this run of the browser.
- Tabs you took out of a group: the site each one was on, so it stays out. This is cleared when the tab closes or moves on, and when the browser starts. A copy stays in the undo history until newer changes push it out.
- Small notes for itself: which built-in groups it has opened, and whether the browser refused to make groups.
A group named after a page or a site carries that name. All of this is in the extension's local storage. It isn't synced.

How it is used
Only to sort your tabs, remember your choices and undo changes. It is never sold, shared or used for ads.

Private windows
It runs in private windows only if you allow it. Nothing about a private tab or group is saved.

The export file
Export saves a file with your settings and the sites you taught it, including the partial paths described above. It doesn't contain your undo history or your open tabs. The file goes to your downloads.

Feedback
"Send feedback" and "Ask for support" open a form on GitHub. The link carries your browser's name and version, the Tab Sorter version and your operating system, so GitHub receives those when the page opens. Sites, tab titles and groups are never included. The form is posted publicly only if you submit it. GitHub's own privacy policy applies there.

Erasing it
Remove the extension and the browser deletes everything it saved. "Start over" and "Forget" can be undone, so a copy stays in the undo history until 10 newer changes push it out. Files you exported are yours to delete.
```

**CONFIRM:** this follows `PRIVACY.md` as it was being edited on December 24, 2026. It leaves out the Chrome Web Store sentence. Compare the two again before pasting.

## Notes to reviewer

```
No account or login is needed. The extension has no server and no remote code.

SOURCE CODE
sites.js is generated by update-sites.py from github.com/v2fly/domain-list-community (MIT). All other code is handwritten. Nothing is minified. sites.js is one long line of JSON data. sort.js may be flagged as minified because its first lines are mostly not indented; it is not.

To rebuild (Python 3.12 or later, no other dependencies):
1. python3 update-sites.py     writes sites.js; needs internet access to github.com
2. python3 build.py --out out  writes out/tab-sorter-firefox.zip
Unzip the result and compare it with the uploaded package.

build.py copies files and writes the Firefox manifest. It removes minimum_chrome_version and background.service_worker, which only Chromium uses.

PERMISSIONS
tabs: read each tab's address and title to pick its group, and move it.
tabGroups: create, name, color and find groups.
storage: settings, taught sites and undo history, in local and session storage.

DATA
data_collection_permissions is "none". There are no fetch, XMLHttpRequest, WebSocket or sendBeacon calls. "Send feedback" and "Ask for support" (links.js) open a GitHub issue form in a new tab when clicked. The link has the browser name and version, extension version and operating system. It has no sites, titles or group names.

HOW TO TEST (desktop Firefox)
1. Install. A setup page opens. Nothing is sorted yet.
2. Pick "Student", then "Sort my tabs".
3. Open https://arxiv.org/. It goes into a group called Reading.
4. Open https://example.com/ in two tabs. They go into a group of their own.
5. Wait 5 seconds, then drag one example.com tab into Reading. The toolbar popup shows the change with Undo. New example.com tabs now open in Reading.
6. In the popup, press Undo. The tab goes back.
7. Select two tabs with Ctrl (Cmd on a Mac), open the popup and choose a group. Both move. Dragging the two selected tabs into a group also works.
8. In the popup, use Rename and "Delete, keep tabs". No tab closes.
9. In Advanced settings, try Export and Import.

Android is not supported.
```

- **CONFIRM:** walk through steps 1 to 9 once in Firefox with the final build. The automated Firefox test covers setup, sorting, repeat sites, dragging one tab, rename, delete and undo with other sites. Steps 7 and 9 were not run in Firefox.

## Release notes for 2.1

```
First public release.
```

## Screenshots needed

1280 x 800 pixels (the largest size shown), or another size at 1.6:1. PNG. No text added to the pictures; put it in the caption. Take them in Firefox with sample sites and no personal tabs, bookmarks or profile picture.

| # | Shows | Caption |
|---|---|---|
| 1 | Firefox window with several named, colored groups | Tabs sorted into named groups as they load. |
| 2 | The popup open over a Firefox window | Move a tab, make a group, or undo from the toolbar button. |
| 3 | Setup, "What are your tabs mostly for?" | Pick what your tabs are mostly for. |
| 4 | Setup, the list of groups | Choose the groups you want. |
| 5 | Popup with Advanced settings open | See and undo recent changes. |
| 6 | Several tabs selected, popup open | Move several selected tabs together. |

The pictures in `docs/media` don't fit as they are: `tabs-*.png` is 2560 x 840, `popup-*.png` is 680 x 798, and `setup-*.png` is 2000 x 1236 (close to 1.6:1). Which browser they show was not checked.

Icon: `icons/icon-128.png` (128 x 128) from the package. The size AMO asks for could not be confirmed.
