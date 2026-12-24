# Chrome Web Store listing

Paste-ready text for each dashboard field. Written against commit `3352c8f` and updated for version 2.1. Rules and sources are in [audit.md](audit.md).

The official pages could only be read through web search, not opened. Fields marked **check** use a name or limit that could not be confirmed there, so trust the dashboard if it differs.

## Before pasting

- [ ] The blocking changes in [audit.md](audit.md#blocking) are done, and the new privacy page is live.
- [ ] The zip was rebuilt with `python3 build.py`. Upload `docs/downloads/tab-sorter-chromium.zip`.
- [ ] Name, summary, version and icon are right in the manifest. They come from the zip and can't be edited in the dashboard.

## Store listing tab

### Name (from the manifest, 11 of 75 characters)

```
TabsForTabs
```

### Summary (from the manifest `description`, 91 of 132 characters)

```
Sorts tabs into named groups as they load, and learns when you drag a tab to another group.
```

### Detailed description

```
TabsForTabs puts your tabs into named, colored tab groups as they load.

When you install it, pick what your tabs are mostly for, such as work, school or shopping. It starts with groups that fit, and you can change every one of them. Nothing moves until you finish setup.

What it does
- Files each new tab into a group by its site.
- Learns from you. Drag a tab to another group and its site goes there from then on.
- Makes a new group from the site you are on, from the toolbar popup.
- Select several tabs and move them to a group together, from the popup or by dragging.
- Gives two or more tabs from the same site their own group, if no other group fits. You can turn this off.
- Undoes changes. The last 10 are kept, including deletes, renames and moves.
- Renames groups or switches them off. Your tabs stay open.
- Exports your settings to a file and imports them again.
- Follows your browser's language, in 53 languages.

Pinned tabs and tabs in split view are left alone.

Your data
TabsForTabs reads the address and title of your open tabs to choose a group for each one. It does not read what is on the pages. It saves your settings, the sites you taught it and your recent changes in this browser. It has no server, account, ads or analytics. If you choose Send feedback, it opens a GitHub page with your browser version, TabsForTabs version and operating system filled in.

In Incognito it only runs if you allow it, and it saves nothing about those tabs.

Permissions
- Tabs: to see each tab's address and title. The browser describes this as reading your browsing history.
- Tab groups: to create, name, color and move groups.
- Storage: to remember your settings and the sites you taught it.

TabsForTabs is free and open source. The code and the issue list are on GitHub.
```

The "Send feedback" sentence is true today. Update it if the prefilled details are removed.

### Category

```
Workflow & Planning
```

It is in the Productivity group and described as helping users "perform their tasks more efficiently". Second choice: Functionality & UI.

### Language

```
English
```

The short description is translated in the package. The detailed description can be added per language later, from the menu at the top of the tab. **check:** English should show where there is none.

### URLs

| Field | Value |
|---|---|
| Official URL | None. It needs a site verified in Google Search Console. Optional. |
| Homepage URL | `https://ericxu1070.github.io/tab-sorter/` |
| Support URL | `https://github.com/ericxu1070/tab-sorter/issues` |

### Mature content (**check**)

No.

### Images

At least one screenshot and the icon are required. None of the pictures now in `docs/media` or `design` has an accepted size.

| Image | Exact size | Needed | Notes |
|---|---|---|---|
| Store icon | 128 x 128 PNG | Yes | Ready: `icons/icon-128.png` |
| Screenshots 1 to 5 | 1280 x 800 | At least 1, at most 5 | 640 x 400 is also accepted. Square corners, no padding, filled to the edge |
| Small promo tile | 440 x 280 PNG or JPEG | Optional by the docs, make it | Items without one are listed after items with one |
| Marquee promo tile | 1400 x 560 PNG or JPEG | Optional | Only used if the store features the item |

Save as PNG without transparency, or JPEG (**check**: the transparency rule wasn't confirmed).

Screenshots to take, in this order:

1. The tab strip with several named groups. Caption: `Tabs go into named groups as they load`
2. The popup open on a site, with the group buttons showing. Caption: `Move a tab, or make a group from its site`
3. The setup page with the profiles. Caption: `Start with groups that fit what you do`
4. The popup after a change, with the Undo bar. Caption: `Undo a move, a rename or a delete`
5. Several tabs selected and moved together. 

Show the extension as it really looks. Keep captions readable at 640 x 400. No badges such as "Editor's choice", no ratings, no Google logos, no real names or accounts in the tabs. The promo tiles need only the icon, the name and a picture of grouped tabs.

### Promo video

Optional. **check:** it takes a YouTube link, so `launch.mp4` would have to be uploaded there first.

## Privacy tab

### Single purpose

```
TabsForTabs organizes the user's open tabs into named tab groups. It files tabs by site, and lets the user correct, rename, undo and back up that grouping.
```

### Permission justifications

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

### Host permission justification

None requested. The field should not appear.

### Remote code

```
No, I am not using remote code
```

### Data usage

Tick **Web history**, and nothing else in today's list.

| Category | Answer | Why |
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

"Web history" is a judgment. Everything stays on the device, but the store's FAQ says local-only handling must still be disclosed, and an undeclared category is a violation. The cost is that the listing will say the extension handles web history.

**From January 2027** the form gets an "Other user data" category for user or technical data sent off the device. If it is there, tick it too and paste:

```
Only when the user clicks Send feedback or Ask for support, the extension opens a GitHub page whose address contains the browser name and version, the extension version and the operating system. This fills in the issue form. No sites, tab titles or groups are included.
```

Don't choose "I do not collect any user data".

### Certifications

Tick all three. **check** the wording, then confirm each is still true:

- User data is not sold or transferred to third parties outside the approved uses.
- User data is not used or transferred for purposes unrelated to the single purpose.
- User data is not used or transferred to determine creditworthiness or for lending.

### Privacy policy URL

```
https://ericxu1070.github.io/tab-sorter/privacy.html
```

## Test instructions tab

No account is needed. The short version is under 500 characters in case the field has a limit (**check**).

```
No account needed.
1. Install. A setup page opens.
2. Open two nytimes.com or bbc.com pages and two amazon.com or ebay.com pages.
3. In setup choose Everyday, then Sort my tabs. The tabs go into News and Shopping.
4. Drag one nytimes.com tab into Shopping. Wait 2 seconds.
5. Open another nytimes.com page. It goes to Shopping.
6. Click the toolbar icon. The Undo bar shows the change. Click Undo.
```

Steps 2 to 5 were run in Chromium on the 2.0 build, with the drag done through the tabs API. Step 6 comes from the code and was not run. Try all of them by hand on the final zip.

## Distribution tab

| Field | Value |
|---|---|
| Payment | Free, no in-app purchases (**check**) |
| Visibility | Public. Unlisted also works for a trial run |
| Regions | All regions |

When submitting, you can turn off automatic publishing. An approved version then waits up to 30 days for you to publish it, and after that it goes back to a draft.
