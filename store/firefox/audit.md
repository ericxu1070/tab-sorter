# Audit for Firefox Add-ons (AMO)

Checked December 24, 2026, against commit `3352c8f`, plus a second lint of the working tree while the multi-tab feature was being written. Line numbers are from the working tree and may shift.

**How the rules were read.** extensionworkshop.com and mozilla.github.io can't be opened from the environment this was done in. The rules come from search extracts of the official pages, not from the full pages. "Unconfirmed" means no extract stated it. Someone should read the [Add-on Policies](https://extensionworkshop.com/documentation/publish/add-on-policies/) in full before submitting: a revision took effect on December 1, 2026, and no list of its changes was found.

## Fix first

| # | Change | Why |
|---|---|---|
| 1 | In `update-sites.py:5`, fetch one fixed commit in place of `master`: `https://github.com/v2fly/domain-list-community/archive/2bf8665122405d576138a21d3c7d98858850b3ef.tar.gz` | A reviewer's rebuild must have no differences, and `master` changes. Tried in a copy: with the script as it stands in the working tree, this commit gives a `sites.js` identical to the one there. |
| 2 | Add build instructions to `README.md`: operating system, Python 3.12 or later, no other dependencies, then `python3 update-sites.py` and `python3 build.py --out out` | The source upload must have a README with every command. `README.md` names only `build.py`, and gives no Python version. |
| 3 | Commit the correction to `PRIVACY.md` and `docs/privacy.html` that another worker made during this audit, and publish the website before submitting | The committed text says nothing is sent until the form is submitted. That isn't accurate for the extension: the details are in the link, so GitHub receives them when the page opens (`links.js:16-17`). `docs/index.html:165` still says it, about the website's own form. See "Feedback link" below. |

## Recommended

| # | Change | Why |
|---|---|---|
| 4 | Raise `strict_min_version` to `140.0` (`manifest.json:38`). Also `tests/build.mjs:9`, `README.md`, `AGENTS.md`, `docs/index.html` and `docs/browsers.json` | Firefox 139 doesn't know `data_collection_permissions`. Clears one linter warning (tried in a copy). |
| 5 | Stop putting the browser, version and system in the feedback link, or say beside the button what it sends | Keeps the "none" declaration beyond question. |
| 6 | Choose a name that differs from the "Tab Sorter" add-ons already on AMO | Avoids confusion. |
| 7 | Consider putting the upstream list in the source upload (359 KB) and letting `update-sites.py` read it | Policy says dependencies must be in the upload or come from official package managers. Whether that covers a data file from GitHub is unconfirmed. |

No change needed: the add-on ID, `gecko_android`, the permissions, or the split view code.

## Linter

`addons-linter` 10.18.0 on `tab-sorter-firefox.zip`, in both listed and self-hosted modes.

**Commit `3352c8f`: 0 errors, 0 notices, 4 warnings.** Warnings don't make the linter fail.

| Warning | Where | Matters? |
|---|---|---|
| `KEY_FIREFOX_UNSUPPORTED_BY_MIN_VERSION`: `data_collection_permissions` needs Firefox 140 | `manifest.json` | Little. Change 4 clears it. |
| `KEY_FIREFOX_ANDROID_UNSUPPORTED_BY_MIN_VERSION`: the same key needs Android 142 | `manifest.json` | No. Android isn't offered. It stays at 140. |
| `INCOMPATIBLE_API`: `tabs.SPLIT_VIEW_ID_NONE` is newer than 139 | `sort.js:101` | No. The code falls back to `-1` with `??`. |
| `ANDROID_INCOMPATIBLE_API`: the same | `sort.js:101` | No. |

**Working tree with the multi-tab feature: 0 errors, 0 notices, 6 warnings.** The two extra are the same split view pair for `popup.js:6`, which has the same fallback.

**Manifest variants, tried in copies of the commit's package:** 140.0 leaves 3 warnings and 142.0 leaves 2. The split view warnings remain because Firefox added that property in 149.

The linter's metadata also lists `sort.js` and `sites.js` as possibly minified. That isn't a warning, and neither file is. `sites.js` is generated data on one line of about 118,000 characters. The linter's test looks at indentation in the first 30 lines, and `sort.js` opens with comments and short declarations. The reviewer notes explain both.

## Rules

Sources: [Policies](https://extensionworkshop.com/documentation/publish/add-on-policies/), [Policies, December 2026 preview](https://extensionworkshop.com/documentation/publish/add-on-policies-preview-2026-12/), [Policies FAQ](https://extensionworkshop.com/documentation/publish/add-on-policies-faq/), [Source code](https://extensionworkshop.com/documentation/publish/source-code-submission/), [Data consent](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/), [Submitting](https://extensionworkshop.com/documentation/publish/submitting-an-add-on/), [Listing guide](https://extensionworkshop.com/documentation/develop/create-an-appealing-listing/), [Manifest key](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/browser_specific_settings), [Add-ons API](https://mozilla.github.io/addons-server/topics/api/addons.html).

### Behavior and code

| Rule | Source | Verdict | Evidence |
|---|---|---|---|
| Name and description match what it does; unexpected features are opt-in | Policies FAQ | Pass | Setup comes first and nothing moves before it: `sort.js:563` onward sets `paused: true`. `tests/firefox.mjs` checks it. |
| Ask only for permissions it needs | Policies | Pass | `tabs`, `tabGroups`, `storage` at `manifest.json:13`. No host permissions. |
| Self-contained, no remote code | Policies | Pass | No `eval`, `new Function` or `fetch` in the extension files. Pages load only packaged scripts: `popup.html`, `welcome.html`, `import.html`. |
| No obfuscated code | Policies FAQ | Pass | Handwritten, except `sites.js`, which is plain data. |
| No remote new tab page | December preview | Pass | The manifest doesn't replace the new tab page. |
| Third-party code under a usable license | Not looked up | Looks fine | `THIRD_PARTY.md` and `LICENSE` ship in the package. |

### Source code

| Rule | Source | Verdict | Evidence |
|---|---|---|---|
| Upload source if any tool generates files in the package | Source code | **Applies** | `update-sites.py` writes `sites.js`. |
| README with every command needed | Source code | **Fix** (2) | `README.md`, "Develop" |
| The rebuild has no differences | Source code | **Fix** (1) | `update-sites.py:5`. `build.py` itself passes: Python 3.12 and 3.13 gave the same zip, byte for byte. |
| Reviewers use Ubuntu 24.04 by default; say so if you need something else | Source code | Pass once stated | Python 3.12 worked here. Ubuntu 24.04 itself was not tried. |
| Build tools are open source and run locally | Source code | Pass | Python standard library only. |
| Dependencies are in the upload or from official package managers | Policies FAQ | Unclear (7) | `update-sites.py` downloads a list from GitHub. |
| At most 200 MB | Submitting | Pass | Source 18 MB, package 76 KB. |

### Data and privacy

| Rule | Source | Verdict | Evidence |
|---|---|---|---|
| New add-ons declare `data_collection_permissions` (since November 3, 2025) | Data consent | Pass | `manifest.json:39` |
| `none` is used alone, and only under `required` | Data consent | Pass | `manifest.json:39` |
| Data handled outside the add-on or browser is declared | Policies, Data consent | See below | `links.js:14-18` |
| Privacy policy if data leaves the device; hosting it on AMO is optional | Submitting, Policies FAQ | Pass after fix 3 | `PRIVACY.md`, `docs/privacy.html` |
| Private browsing data isn't stored | Exact AMO wording unconfirmed | Pass in code | `sort.js:94-98`; `tests/private.mjs` checks it in Chromium |

**Feedback link.** "Send feedback" and "Ask for support" open GitHub with the browser name and version, extension version and system in the address. Mozilla's `technicalAndInteraction` type covers "device and browser info". The policy allows sending without a separate prompt when it directly follows one deliberate click on a clearly labeled control, and the interface makes clear what is sent and to what kind of service. That section is titled for "single-use" extensions, so whether it covers this button is unconfirmed. The button labels don't say what is sent. "None" is defensible, but change 5 removes the question. `technicalAndInteraction` can't be `required`, only `optional`.

### Manifest and compatibility

| Rule | Source | Verdict | Evidence |
|---|---|---|---|
| Manifest V3 needs a `gecko.id`: a GUID or an email-like string of at most 80 characters | Manifest key | Pass | `tab-sorter@ericxu1070` at `manifest.json:37`: 21 characters. It matches the linter's pattern, which doesn't require a domain ending. |
| The ID is unique on AMO | Manifest key | Unknown until upload | AMO checks at first signing. |
| `strict_min_version` covers the APIs used | [Mozilla blog](https://blog.mozilla.org/addons/2025/04/30/webextensions-support-for-tab-groups/), [MDN 139 notes](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/139) | Pass; 140 is better (4) | `tabGroups` arrived in 139. Only Firefox 162 on Linux was run. |
| Without `gecko_android`, AMO lists it for desktop only | Manifest key | Pass | The key is absent. Leave it out. |
| Android support only after checking it | [Android guide](https://extensionworkshop.com/documentation/develop/developing-extensions-for-firefox-for-android/) | Desktop only | Mozilla bugs say `groupId` is always -1 on Android ([1959713](https://bugzilla.mozilla.org/show_bug.cgi?id=1959713)). They may predate Android's own tab groups; current support is unconfirmed. |

### Listing

| Rule | Source | Verdict |
|---|---|---|
| A listed add-on needs a name, summary, category and license | Add-ons API | Ready |
| Summary of at most 250 characters | [MDN listing guide](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/Listing) (old page) | Pass: 91 |
| Up to 2 categories; `tabs` exists | Submitting, [Categories](https://addons-server.readthedocs.io/en/latest/topics/api/categories.html) | Ready |
| License from the list; `MIT` exists | [Licenses](https://addons-server.readthedocs.io/en/latest/topics/api/licenses.html) | Ready |
| Screenshots 1280 x 800 or 1.6:1, no added text | Listing guide | **To make** |
| Doesn't imply Mozilla made or endorses it | [Distribution agreement](https://extensionworkshop.com/documentation/publish/firefox-add-on-distribution-agreement/) | Pass |
| Names don't clash | No rule found | [Two](https://addons.mozilla.org/en-US/firefox/addon/tab-sorter/) [others](https://addons.mozilla.org/en-US/firefox/addon/tab-sorter-/) are called "Tab Sorter" (6) |

**Unconfirmed:** the name length limit, the list and number of tags, the listing icon size, screenshot file limits, API rate limits, any age requirement in the distribution agreement, and what the new Developer Hub changed.

## Submitting

### What only the account owner can do

1. Create or sign in to a Mozilla account and turn on two-step authentication ([required to use the Developer Hub](https://blog.mozilla.org/addons/2021/03/11/two-factor-authentication-required-for-extension-developers/)).
2. Read and accept the distribution agreement and policies.
3. Choose the public display name, the support email and the add-on name.
4. For the API route, create the API key and secret.
5. Submit, or approve someone else submitting, and answer reviewers.

### Website or API

The website is simpler for the first submission: it shows every field, the source upload and the screenshots in one place. The API suits later versions.

**API.** `web-ext sign` can create a new listing ([command reference](https://extensionworkshop.com/documentation/develop/web-ext-command-reference/)). The first listed version needs a metadata file with at least the categories, summary and license:

```json
{
  "categories": ["tabs"],
  "summary": { "en-US": "Sorts tabs into named groups as they load, and learns when you drag a tab to another group." },
  "version": { "license": "MIT" }
}
```

It can also hold `name`, `slug`, `description`, `homepage`, `support_url`, `support_email`, `tags`, and `approval_notes` inside `version`. The shape of `categories` is unconfirmed: one API extract shows a plain list, another shows lists grouped by app.

```sh
python3 build.py --out OUT
unzip OUT/tab-sorter-firefox.zip -d OUT/firefox
npx web-ext sign --source-dir OUT/firefox --artifacts-dir OUT/signed \
  --channel listed --amo-metadata OUT/metadata.json \
  --upload-source-code OUT/source.zip --approval-timeout 0
```

- Use the unzipped Firefox package, not the repo folder, which holds the Chromium manifest entries, tests and website.
- Set `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET` in the environment. Never put them in the repo or in chat.
- Running this submits the add-on. There is no dry run in its help text.
- Screenshots and the privacy policy use separate API calls, or can be added on the website afterward.
- Whether a brand-new account can use the API before accepting the agreement on the website is unconfirmed. Accept it there first.

After submission, signing can take up to 24 hours, or longer if it is picked for manual review. A person can review it at any time, including after it is published ([signing overview](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/)).

## Not checked

- Firefox 139 and 140, and Firefox on Windows or Mac.
- The multi-tab feature in Firefox. The Firefox test run (all checks passed) used the package from commit `3352c8f`.
- Whether the homepage and support links open.
