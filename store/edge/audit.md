# Microsoft Edge Add-ons audit

Checked on December 24, 2026 against version 2.1, commit `cab5887`. Line numbers are for that commit.

**How the rules were read:** learn.microsoft.com was blocked here. The publishing, registration, API and support pages were read in full from Microsoft's own [docs repository][repo]. The developer policies aren't in that repository, so rules marked **search** come from web search summaries of the [policy page][policies]. Read that page once before submitting. What could not be confirmed is listed [at the end](#not-confirmed).

## Blocking

### 1. The privacy policy names another browser's store and never names Edge

Policy 1.5.2 says the policy "should primarily refer to the Microsoft Edge browser and not other browsers" (**search**). `PRIVACY.md:23` and `docs/privacy.html:45` cite the Chrome Web Store User Data Policy. Neither file mentions Edge.

Pick one:

- **Safer:** publish an Edge copy, such as `docs/privacy-edge.html`, without that sentence and with "Microsoft Edge" named near the top. Use its address in Partner Center.
- **Smaller:** keep one page and add a sentence naming Microsoft Edge first. The Chrome sentence stays, so some risk stays.

This is blocking by judgment: the rule says "should". One developer reports a [failed review][qa-privacy] under 1.5.2, over a different problem: the page was judged not to contain a policy.

Nothing else in the package or manifest was found that must change first.

## Decide before submitting

### Name

Policy 1.1.2 bars names similar to other extensions (**search**). [TabSorter - Group Tabs & Find Duplicates][tabsorter] is already in Edge Add-ons and also groups tabs. "Tab Sorter Pro" is reported to be there too. The owner should choose between keeping "Tab Sorter" and accepting that risk, or using a more distinct name. The name comes from `manifest.json:3`, so changing it means a new zip.

## Recommended

- **Take the screenshots in Edge.** They are optional, but `store/images/chrome-*.png` show another browser. A search summary also mentioned a developer rejected over a Chrome icon in a screenshot. That report couldn't be opened. `store/shots.mjs` could take an Edge path.
- **Let the tests accept Edge's address.** `tests/lib.mjs:29` waits for `chrome://extensions`, which Edge reports as `edge://extensions`. Use `/^(chrome|edge):\/\/extensions/.test(t.url)`. Without it four sets can't finish in Edge.
- **Filter shadow libraries and adult domains out of the site list.** `sites.js:3` has names such as `sci-hub.ee` and `facebookofsex.com`. They only label tabs, and no rule against that was found, but a reviewer may ask. Add them to `SKIP` in `update-sites.py`, then regenerate.
- **Put `sites.js` on several lines.** It isn't obfuscated, but reviewers can ask for code they can't read to be reworked.
- **Update the website after approval.** `docs/index.html:113` says it isn't in any store.

## Rule by rule

| Rule | Source | Verdict | Evidence |
|---|---|---|---|
| 1.1 Listing matches what the extension does | [Policies][policies], search | Pass | [listing.md](listing.md) |
| 1.1.1 One narrow purpose | [Policies][policies], search. [Publish][publish] | Pass | `manifest.json:5`. All actions serve tab grouping |
| 1.1.2 No similar name or icon | [Policies][policies], search | **Risk** | `manifest.json:3`. See [Name](#name) |
| 1.1.2 No reference to other browsers | [Policies][policies], search | Pass with [listing.md](listing.md) | Name and description name none: `manifest.json:3`, `manifest.json:5`. The pages people see name none. Code comments do, such as `sort.js:1` |
| 1.1.3 Fully working, no broken links | [Policies][policies], search | Pass, except the website | Tests below. The website and privacy page could not be opened from here |
| 1.1.4 At most seven relevant search terms, 30 characters each, 21 words in all | [Policies][policies], search. [Publish][publish] | Pass | [listing.md](listing.md#search-terms-at-most-7-terms-30-characters-each-21-words-in-all) |
| 1.1.7 No obfuscated code | [Policies][policies], search | Pass | Source as written. `sites.js:1-2` names its generator and source |
| 1.1.8 No change to search, home or new tab page | [Policies][policies], search | Pass | No override keys in `manifest.json` |
| 1.2 Permissions declared, no malware | [Policies][policies], search | Pass | `manifest.json:13-17` |
| No remote code in Manifest V3 | [Publish][publish] | Pass | `sort.js:3` loads three packaged files. Pages load only local scripts: `popup.html:61-65` |
| 1.4 Responsive, doesn't close unexpectedly | [Policies][policies], search | Pass on Linux | Tests below. Windows and macOS weren't tested |
| 1.5.1 Browsing activity only for a disclosed, visible feature. Data use stated at install | [Policies][policies], search | Pass | `welcome.html:26` says what is read and saved on the first screen, before anything is sorted (`sort.js:122`) |
| 1.5.2 Privacy policy primarily about Edge | [Policies][policies], search | **Fix** | Blocking 1 |
| 1.5.3 Opt-in before sharing with third parties | [Policies][policies], search | Pass | No network code. `links.js:14-18` opens GitHub with versions in the address, only after a click |
| Working, up-to-date privacy policy URL | [Publish][publish] | Pass once the page is live | `docs/privacy.html`. Not opened from here |
| Privacy answers complete and consistent with the code | [Publish][publish] | Pass with [listing.md](listing.md#data-usage) | |
| 1.6 Only permissions needed now, none for later | [Policies][policies], search. [Publish][publish] | Pass | `tabs`: `rules.js:55-58`. `tabGroups`: `sort.js:89`, `sort.js:570`. `storage`: `sort.js:9`, `sort.js:380` |
| 1.7 Localized for each language claimed | [Policies][policies], search | Pass | English only, no `_locales` |
| 1.8 to 1.10 Payments, notifications, ads | [Policies][policies], search | Not applicable | None used |
| 2.1 No mature content | [Policies][policies], search | Pass | Domains in `sites.js` are data. See Recommended |
| `tabs`, `tabGroups`, `storage`, `runtime` work in Edge | [Supported APIs][apis] | Pass | Listed for Manifest V3 on Windows, macOS and Linux. `tabGroups` isn't listed for Android, so this is desktop only |
| Description 250 to 10,000 characters | [Publish][publish] | Pass | [listing.md](listing.md) |
| Zip holds the manifest and all files | [Publish][publish] | Pass | 78 KB, 23 files. A fresh build matched `docs/downloads` byte for byte |
| Logo 1:1, 300 x 300, at least 128 x 128 | [Publish][publish] | Pass | `store/images/logo-300x300.png` |
| Tiles 440 x 280 and 1400 x 560, up to 6 screenshots at 1280 x 800 | [Publish][publish] | Tiles pass, screenshots to make | `store/images/` |

## Tested in Edge

Microsoft Edge 159.0.4402.72 for Linux, the newest stable package on packages.microsoft.com that day. Headless, new profile for each run.

| Set | As committed | With the `edge://` fix |
|---|---|---|
| several | 25 of 27 | 27 of 27 |
| popup | 20 | 20 |
| sorting | 17 | 17 |
| fixes | 26 of 27 | 27 of 27 |
| undo | 25 | 25 |
| restart | 0 of 19 | 19 of 19 |
| private | 0 of 9 | 9 of 9 |
| setup | 11 | 11 |
| compat | 13 | 13 |
| build | 10 | 10 |
| rules (runs in Node) | 42 | 42 |
| firefox, zen (always Firefox) | 17, 14 | 17, 14 |
| **Total** | **220 of 251** | **251 of 251, twice** |

- All 31 misses have one cause: the test helper waits for `chrome://extensions`. It is a test problem, not an extension problem.
- 5 of the 27 `several` checks also run in Firefox. 163 checks ran in Edge, not counting `build`.
- The unpacked store zip passed every Edge check too. Its Firefox checks can't pass, because that zip has no Firefox manifest.
- Version 2.0 was run four times on 159 with the fix. One run, on the unpacked zip, passed every Edge check. In the other three, `popup` ran out of time twice and one check in `fixes` failed once. Other work was running on the machine. The cause wasn't traced.
- The steps in the certification notes ran on the store zip. Feedback names the browser correctly, as "Microsoft Edge 159".

Not tested: Windows, macOS, vertical tabs, workspaces, drags and selection by mouse, and version 2.1 in any other Edge version. The manifest allows 123 and later.

## Account and submission

| Rule | Source |
|---|---|
| Registration is free and needs a personal Microsoft account. A GitHub account can be used to create one. Work or school accounts aren't accepted | [Register][register] |
| Country and account type can't be changed after enrolling. The publisher name has at most 50 characters | [Register][register] |
| An individual account mainly checks that the publisher name is free. A company account takes days to weeks and may need documents | [Register][register] |
| Certification takes up to seven business days | [Publish][publish] |
| The first submission must be made in Partner Center. The API can't create a product or change listing text | [Update API][api] |
| Later versions can go through the API, with a Client ID and API key made on the Publish API page. Keys expire | [Update API][api] |

One developer reports an individual enrollment [blocked][qa-enroll] by an automatic trust check, so register early.

## Not confirmed

- The exact policy wording and its date, and sections 1.3, 1.11 to 1.13 and 2.2.
- Whether local-only data counts as "collected" on the Privacy page.
- The category list. The guide's picture shows only Accessibility.
- Character limits for permission justifications.
- Whether the small tile is required. The guide says optional, a policy summary says required.
- Whether "Tab Sorter Pro" is in Edge Add-ons now.
- The live website and privacy page, which were blocked here.

[repo]: https://github.com/MicrosoftDocs/edge-developer/tree/main/microsoft-edge/extensions
[policies]: https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies
[publish]: https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension
[register]: https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/create-dev-account
[api]: https://learn.microsoft.com/en-us/microsoft-edge/extensions/update/api/using-addons-api
[apis]: https://learn.microsoft.com/en-us/microsoft-edge/extensions/developer-guide/api-support
[tabsorter]: https://microsoftedge.microsoft.com/addons/detail/tabsorter-group-tabs-/egmpcecijbojdglnnhfblfiebcmpdgco
[qa-privacy]: https://learn.microsoft.com/en-us/answers/questions/2398562/the-url-you-have-provided-does-not-contain-a-priva?forum=microsoftedge-all
[qa-enroll]: https://learn.microsoft.com/en-us/answers/questions/6063125/edge-add-ons-individual-developer-enrollment-block
