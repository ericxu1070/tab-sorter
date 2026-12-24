# Chrome Web Store audit

Checked on December 24, 2026 against commit `3352c8f` (version 2.0). Line numbers are for that commit.

**How the rules were read:** the official site was blocked for both shell and page fetching, so every rule comes from web search summaries of the official pages, not from the pages themselves. Read the policy page once before submitting. Things that could not be confirmed are listed [at the end](#not-confirmed).

**Not covered:** the feature that moves several selected tabs. It was still being written. Check it again for new permissions, new saved data and private windows.

## Blocking

These need changes before submitting.

### 1. The privacy policy is wrong about the undo history

It says undo steps keep tabs "as numbers, without addresses or titles", and that the site of a tab you took out of a group is "cleared when the tab closes or moves on, and when the browser starts".

Each undo step also stores a copy of that list, with the site names (`sort.js:390`, `sort.js:404`). The copy stays until 10 newer changes push it out. In a run of the 2.0 build, a tab pulled out of a group left `{"577744681":"ebay.com"}` inside the next history step.

Fix the text in `PRIVACY.md:13`, `PRIVACY.md:16`, `docs/privacy.html:36` and `docs/privacy.html:39`:

> Tabs are kept as numbers, without titles. The one exception is tabs you had taken out of a group: the site each one was on is kept with the change.

> This is cleared when the tab closes or moves on, and when the browser starts. A copy stays with your last 10 changes, so Undo can bring it back.

Leaving the copy out of `sort.js` would also work, but Undo reads it (`sort.js:428`). The comment at `sort.js:315` has the same mistake.

### 2. The privacy policy is wrong about feedback

It says "Nothing is sent until you submit the form". The button opens a GitHub address that already contains the browser, version and system (`links.js:16-17`), so GitHub gets them when the page opens.

Fix `PRIVACY.md:30`, `docs/privacy.html:50` and `docs/index.html:141`:

> GitHub receives those details when the page opens. Nothing is posted until you submit the form, which is public and needs a GitHub account.

### 3. The Limited Use statement is missing

The store wants a sentence on the extension's website, on the homepage or one click from it, saying that data use follows the Limited Use rules. Neither page has one. `docs/index.html` already links to the privacy page, so add it there and in `PRIVACY.md`. This follows the policy's own sample:

> TabsForTabs's use of information received from Google APIs will adhere to the Chrome Web Store User Data Policy, including the Limited Use requirements.

### 4. The setup page doesn't say what is read or saved

The policy asks for a prominent disclosure and the user's consent, and the FAQ says it must be in the product itself, not only in a policy or listing. The troubleshooting page says the listing is enough. The sources conflict, so blocking is a judgment: the fix is small and the 2026 rules are stricter.

Setup is a good place, because nothing is sorted until it is finished (`sort.js:115`, `sort.js:552`). Add this to the first step in `welcome.html`, visible without scrolling, with a link to the privacy page:

> TabsForTabs reads the address and title of your open tabs to pick a group. It saves your settings and the sites you teach it in this browser.

### 5. No screenshot has an accepted size

At least one is required, at 1280 x 800 or 640 x 400. Existing pictures are 680 x 798, 2000 x 1236, 2560 x 840 and similar. The list to make is in [listing.md](listing.md#images).

## Recommended

- **List all saved items.** The policy leaves out which built-in groups were opened (`sort.js:88`), whether setup is finished and whether you used it before profiles existed (`rules.js:78`). None of it is sensitive.
- **Link the privacy policy from the popup footer** (`popup.html:60`).
- **Filter shadow libraries and adult domains out of the site list.** `sites.js` includes names such as `sci-hub.se`, `z-lib.org` and `facebookofsex.com`. They only label tabs, and no rule against that was found, but a reviewer may ask. Add them to `SKIP` in `update-sites.py`, then regenerate.
- **Put `sites.js` on several lines.** It is plain data and allowed as it is. One site per line is easier to review. Change `update-sites.py`, not the file.
- **Add `homepage_url` to the manifest.** Optional.
- **Update the website after approval.** It and `README.md` say the extension is in no store.

## Rule by rule

| Rule | Source | Verdict | Evidence |
|---|---|---|---|
| One narrow, easy to understand purpose | [Quality guidelines][quality] | Pass | Everything serves tab grouping: `sort.js:244-286`. Backup and feedback support it |
| Narrowest permissions, none for future features | [Policies][policies] | Pass | `manifest.json:12-16`. Details below |
| No broad host access without need | [Review process][review] | Pass | No `host_permissions` or `content_scripts` in `manifest.json` |
| Manifest V3, no remote code | [Privacy fields][privacyfields] | Pass | `importScripts` loads three packaged files (`sort.js:3`). Pages load only local scripts (`popup.html:61-65`, `welcome.html:50-54`, `import.html:20-23`). No `eval`, `new Function`, `fetch` or remote script found |
| No obfuscation. Minifying is allowed | [Code readability][readability] | Pass | Code is as written. `sites.js` is a compact list of domains with a header naming its source. `update-sites.py` makes it |
| Imported files are data, not code | [Privacy fields][privacyfields] | Pass | `backup.js:7-37` parses JSON and rejects anything unexpected |
| Privacy policy needed, even for local-only data | [User data FAQ][userdata] | **Fix** | It exists, but see blocking 1 and 2 |
| Limited Use statement on the website | [Limited Use][limited], [User data FAQ][userdata] | **Fix** | Blocking 3 |
| Prominent disclosure and consent | [Policies][policies], [2026 update][policy2026], [User data FAQ][userdata] | **Fix** | Blocking 4 |
| Web browsing activity only for a feature described in the listing and the interface | [Policies][policies] | Pass with the new listing and blocking 4 | Addresses are used to choose a group: `rules.js:55-72`, `rules.js:218-221` |
| Collected data strictly necessary for the purpose | [2026 update][policy2026] | Pass | Taught sites, undo and tab positions all serve grouping |
| No sale, ads or unrelated transfer | [Limited Use][limited] | Pass | No network code. Only `links.js:17` opens an outside page with details in it, after a click |
| Dashboard answers match the code | [Troubleshooting][trouble] | Pass if [listing.md](listing.md#data-usage) is followed | |
| Private tabs aren't saved, as the policy claims | [Policies][policies] | Pass, by reading | `sort.js:94-98`, `sort.js:146`, `sort.js:181-186`, `sort.js:647`. `tests/private.mjs` covers it but was not run for this audit |
| Name up to 75 characters, summary up to 132 | [Name][name], [Description][description] | Pass | 11 and 91: `manifest.json:3`, `manifest.json:5` |
| No misleading or blank listing text, no superlatives or status claims | [Listing requirements][listingreq], [Troubleshooting][trouble] | Pass | [listing.md](listing.md) |
| No keyword spam. At most five sites or brands listed | [Spam FAQ][spam] | Pass | The description lists no example sites. "Tab" and "group" appear more than five times, which the FAQ allows where it is natural |
| Google trademarks need attribution, and no Google logos | [Branding][branding] | Pass | None in the name, icon or description |
| Icon 128 x 128 PNG, 96 x 96 artwork, 16 px clear on each side | [Images][images] | Pass | `icons/icon-128.png` artwork measures 96 x 84, with 16 px left and right and 22 px above and below |
| At least one screenshot | [Images][images], [Listing fields][listingfields] | **Fix** | Blocking 5 |
| Affiliate links disclosed | [Affiliate ads][affiliate] | Not applicable | The only outside address opened is the GitHub repo: `links.js:2` |
| Manifest at the top of the zip, 2 GB at most | [Publish][publish] | Pass | 76 KB, 23 files, `manifest.json` at the top. A fresh build matched `docs/downloads` byte for byte |

## Permissions

| Permission | Needed | Why | Install warning |
|---|---|---|---|
| `tabs` | Yes | It gives access to `url` and `title`, read for every tab as it loads (`sort.js:590-616`, `rules.js:55-58`) and for learning (`sort.js:756`). `activeTab` covers one tab after a click. Host access would be broader | "Read your browsing history" |
| `tabGroups` | Yes | `chrome.tabGroups` query, get, update, move and events (`sort.js:89`, `sort.js:97`, `sort.js:543`, `sort.js:695-711`) | "View and manage your tab groups" |
| `storage` | Yes | Settings and history (`sort.js:9`, `sort.js:405`), session state (`sort.js:353`) | None |

Source: [Permissions list][permissions], [tabs API][tabsapi]. No declared permission is unused.

## Account and submission

| Rule | Source |
|---|---|
| Registration needs a one-time fee and acceptance of the developer agreement | [Register][register] |
| The developer account email can't be changed later | [Register][register] |
| A publisher name and a verified contact email are required | [Account setup][account], [Publish][publish] |
| 2-Step Verification is required to publish or update | [Policies][policies] |
| Every developer declares trader or non-trader. A trader's name, address and phone number are verified and shown on the listing | [Trader FAQ][trader] |
| New publishers can have two published extensions, and can ask for more | [2026 review update][review2026] |
| The API can't create an item. The first upload and the Store listing and Privacy tabs are done in the dashboard | [Using the API][api] |
| Later versions can go through API v2, with a higher version number. New publishers can't use v1 | [Using the API][api], [December 2026 update][dec2026] |
| Review usually takes a few days and can take a few weeks. New developers and new extensions may get a closer look. Contact support after three weeks | [Review process][review] |
| From January 2027 the privacy form changes, with a four-week transition. After it, a privacy policy URL and a data choice are required | [December 2026 update][dec2026] |

## Not confirmed

- The registration fee amount. Community posts say 5 US dollars.
- Character limits for the detailed description, permission justifications and test instructions.
- The exact names and definitions of the data categories, and the wording of the three certifications.
- Whether screenshots may have transparency, and whether the promo video must be on YouTube.
- Whether the live dashboard insists on the small promo tile. The docs call it optional.
- The live privacy page. This environment blocks that site, so `docs/privacy.html` in the repo was checked instead.

[quality]: https://developer.chrome.com/docs/webstore/program-policies/quality-guidelines
[policies]: https://developer.chrome.com/docs/webstore/program-policies/policies
[review]: https://developer.chrome.com/docs/webstore/review-process
[privacyfields]: https://developer.chrome.com/docs/webstore/cws-dashboard-privacy
[readability]: https://developer.chrome.com/docs/webstore/program-policies/code-readability
[userdata]: https://developer.chrome.com/docs/webstore/program-policies/user-data-faq/
[limited]: https://developer.chrome.com/docs/webstore/program-policies/limited-use/
[policy2026]: https://developer.chrome.com/blog/cws-policy-updates-2026
[trouble]: https://developer.chrome.com/docs/webstore/troubleshooting
[name]: https://developer.chrome.com/docs/extensions/reference/manifest/name
[description]: https://developer.chrome.com/docs/extensions/reference/manifest/description
[listingreq]: https://developer.chrome.com/docs/webstore/program-policies/listing-requirements
[listingfields]: https://developer.chrome.com/docs/webstore/cws-dashboard-listing
[spam]: https://developer.chrome.com/docs/webstore/program-policies/spam-faq
[branding]: https://developer.chrome.com/docs/webstore/branding
[images]: https://developer.chrome.com/docs/webstore/images
[affiliate]: https://developer.chrome.com/docs/webstore/program-policies/affiliate-ads
[publish]: https://developer.chrome.com/docs/webstore/publish
[permissions]: https://developer.chrome.com/docs/extensions/reference/permissions-list
[tabsapi]: https://developer.chrome.com/docs/extensions/reference/api/tabs
[register]: https://developer.chrome.com/docs/webstore/register
[account]: https://developer.chrome.com/docs/webstore/set-up-account
[trader]: https://developer.chrome.com/docs/webstore/program-policies/trader-verification-faq
[review2026]: https://developer.chrome.com/blog/cws-review-updates-2026
[api]: https://developer.chrome.com/docs/webstore/using-api
[dec2026]: https://developer.chrome.com/blog/cws-updates-dec-2026
