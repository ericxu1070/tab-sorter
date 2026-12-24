# Microsoft Edge Add-ons listing

Paste-ready text for each Partner Center page, in the order the pages appear. Written for version 2.1, commit `cab5887`. Rules, sources and test results are in [audit.md](audit.md).

Fields marked **check** use something that could not be confirmed, so trust Partner Center if it differs.

## Before pasting

- [ ] The blocking changes in [audit.md](audit.md#blocking) are done, and the new privacy page is live.
- [ ] The zip was rebuilt with `python3 build.py`.
- [ ] Name, short description and version are right in the manifest. They can't be edited in Partner Center.

## Packages

Upload `tab-sorter-edge.zip`, made by `python3 build.py --out DIR`. It is the Chromium package with its description in English only. Partner Center asks for a description and a logo for every language it finds behind a translated description, and [finds only one](https://github.com/MicrosoftDocs/edge-developer/blob/main/microsoft-edge/extensions/publish/publish-extension.md#if-a-single-locale-appears-but-the-package-includes-multiple-languages) when it is plain text. The extension itself still shows every language.

## Availability

| Field | Value |
|---|---|
| Visibility | Public |
| Markets | All markets, including future ones (the default) |

## Properties

| Field | Value |
|---|---|
| Category | Productivity (**check** that the list has it) |
| Website | `https://ericxu1070.github.io/tab-sorter/` |
| Support contact detail | `https://github.com/ericxu1070/tab-sorter/issues` |
| Mature content | Leave unticked |

## Privacy

### Single purpose description (limit 1,000 characters)

```
TabsForTabs organizes the user's open tabs into named tab groups. It files tabs by site, and lets the user correct, rename, undo and back up that grouping.
```

### Permission justification

`tabs`:

```
TabsForTabs chooses a group for each tab from the tab's address and title, so it needs the url and title of all open tabs, including tabs that finish loading in the background. It also uses the address to remember which group the user wants for a site after they drag a tab. activeTab is not enough: it covers only the current tab, and only after a click. No host permissions are requested and page content is never read.
```

`tabGroups`:

```
Creating named, colored tab groups is the extension's main function. It uses this permission to find the groups that are open, to name, color, collapse and move them, and to notice when the user renames a group so the new name is kept.
```

`storage`:

```
Saves the user's settings on this device: chosen, renamed and switched-off groups, the sites the user taught it, and the last 10 changes for undo. Session storage holds tab and group numbers, group names and group colors until the browser closes, to notice when the user moves a tab. Sync storage is not used.
```

### Are you using remote code?

```
No, I am not using remote code
```

### Data usage

Tick **Web history** and nothing else.

| Box | Tick | Why |
|---|---|---|
| Personally identifiable information | No | |
| Health information | No | |
| Financial and payment information | No | Bank sites are only matched by address |
| Authentication information | No | |
| Personal communications | No | |
| Location | No | |
| **Web history** | **Yes** | It reads tab addresses and titles, and saves sites the user taught it or took out of a group |
| User activity | No | It notices tab moves, not clicks, keys, mouse or scrolling |
| Website content | No | It has no access to pages |

"Web history" is a judgment. Nothing leaves the device by itself, and no Microsoft page found says whether local-only data counts as collected. Policy 1.5.1 covers accessing and using browsing activity as well as sending it, so ticking it is the safer answer. The answers are shown on the public listing.

### Certifications

Tick all three. They are true today:

- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

### Privacy policy URL

```
https://ericxu1070.github.io/tab-sorter/privacy-edge.html
```

If a separate Edge policy page is made instead, use its address here and in the setup page link.

## Store listings: English (United States)

Only English should be listed. If more appear, Remove takes a language off the listing.

### Extension name (from the manifest)

```
TabsForTabs
```

How the name was checked: [audit.md](audit.md#name).

### Short description (from the manifest)

```
Sorts tabs into named groups as they load, and learns when you drag a tab to another group.
```

### Description (250 to 10,000 characters)

```
TabsForTabs puts your tabs into named, colored tab groups as they load in Microsoft Edge.

When you install it, pick what your tabs are mostly for, such as work, school or shopping. It starts with groups that fit, and you can change every one of them. Nothing moves until you finish setup.

What it does
- Files each new tab into a group by its site. A new group starts once two tabs belong in it.
- Learns from you. Drag a tab to another group and its site goes there from then on.
- Makes a new group from the site you are on, from the toolbar popup.
- Moves several tabs together. Select them, then pick a group in the popup or drag them into one.
- Gives two or more tabs from the same site their own group, if no other group fits. You can turn this off.
- Undoes changes. The last 10 are kept, including deletes, renames and moves.
- Renames groups or switches them off. Your tabs stay open.
- Exports your settings to a file and imports them again.
- Follows your browser's language, in 53 languages.

Pinned tabs and tabs in split screen are left alone.

Your data
TabsForTabs reads the address and title of your open tabs to choose a group for each one. It does not read what is on the pages. It saves your settings, the sites you taught it and your recent changes in this browser. It has no server, account, ads or analytics. If you choose Send feedback, it opens a GitHub page with your browser version, TabsForTabs version and operating system filled in.

In InPrivate windows it only runs if you allow it, and it saves nothing about those tabs.

Permissions
- Tabs: to see each tab's address and title. The browser may describe this as reading your browsing history.
- Tab groups: to create, name, color and move groups.
- Storage: to remember your settings and the sites you taught it.

TabsForTabs is free and open source. The code and the issue list are on GitHub.
```

**New feature, flagged:** the line "Moves several tabs together" describes the feature added in 2.1. It passed in Edge with the selection and the drag done through the tabs API, not by hand. Try both by hand, or remove the line.

### Search terms (at most 7 terms, 30 characters each, 21 words in all)

```
tab groups
tab organizer
tab manager
group tabs
sort tabs
auto group tabs
sort tabs into groups
```

### YouTube video URL

Leave empty. It only takes a YouTube link, and ads must be off.

### Images

| Image | Exact size | Needed | State |
|---|---|---|---|
| Extension logo | 300 x 300 (at least 128 x 128, square) | Yes | `store/images/logo-300x300.png` fits |
| Small promotional tile | 440 x 280 | Optional in the guide, listed as required elsewhere. Upload it | `store/images/promo-440x280.png` fits |
| Large promotional tile | 1400 x 560 PNG | Optional | `store/images/promo-1400x560.png` fits |
| Screenshots, up to 6 | 1280 x 800 | Optional, but upload some | `store/images/edge-1.png` to `edge-5.png` fit |

Don't upload `store/images/chrome-*.png` or `firefox-*.png`: they show other browsers. For smaller screenshots the guide's text says 640 x 480 and its picture of the form says 640 x 400, so use 1280 x 800.

What they show:

1. The tab strip with several named groups.
2. The popup open on a site, with the group buttons showing.
3. The setup page with the profiles.
4. The popup after a change, with the Undo bar.
5. Several tabs selected, with the popup open.

Use made-up pages, and no real accounts, other companies' logos or ratings.

## Submit your extension

### Notes for certification (under 2,000 characters)

```
No account or test login is needed. The extension has one purpose: sorting open tabs into named tab groups.

Steps
1. Install it. A setup page opens. Nothing is sorted until setup is finished.
2. Open two news pages (nytimes.com, bbc.com) and two shop pages (amazon.com, ebay.com).
3. On the setup page choose Everyday, then Sort my tabs. The tabs go into groups named News and Shopping. A new group needs two tabs.
4. Wait 5 seconds. Drag the nytimes.com tab into Shopping and wait 2 seconds.
5. Open another nytimes.com page. It goes into Shopping.
6. Click the toolbar icon. A bar says "Dragged nytimes.com to Shopping". Click Undo. The dragged tab goes back to News.
7. Select two tabs with Ctrl+click, open the popup and pick a group. Both tabs move.
8. Pin a tab. It is left alone.

What to expect
- The tabs permission is used to read each tab's address and title. There are no host permissions or content scripts.
- The extension makes no network requests. All code is in the package. sites.js is a generated list of domain names, used only to match a tab's address to a group.
- "Send feedback" opens a GitHub page with the browser version, extension version and operating system in its address.
- To test InPrivate windows, allow the extension there in its details at edge://extensions. It sorts tabs in those windows and saves nothing about them.
```

Steps 1 to 7 ran in Edge 159 for Linux with the built 2.1 package, with drags and selection done through the tabs API and buttons clicked by script. Pinned tabs and InPrivate are covered by the test suite. Try the steps once by hand on the final zip.
