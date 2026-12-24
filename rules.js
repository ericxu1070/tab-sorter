const CHARTS = ["tradingview.com", "finviz.com", "finance.yahoo.com", "google.com/finance", "marketwatch.com", "investing.com", "seekingalpha.com", "stockanalysis.com", "barchart.com", "morningstar.com", "koyfin.com", "stocktwits.com", "unusualwhales.com", "tipranks.com", "coinmarketcap.com", "coingecko.com"];

// First match wins. A string is a site (subdomains included) with an optional path prefix;
// a regex is tested against "host/path title". Query strings are ignored, so sign-in
// pages that only mention a site in ?continue= don't match it.
const RULES = [
  ["Team chat", "purple", ["app.slack.com", "slack.com", "teams.microsoft.com", "teams.live.com", "app.zoom.us", "meet.google.com", "chat.google.com", "webex.com"]],
  ["Mail & Calendar", "red", ["mail.google.com", "calendar.google.com", "calendar.notion.so", "meet.google.com", "groups.google.com", "outlook.office.com", "outlook.live.com", "app.zoom.us", "app.read.ai", "app.slack.com"]],
  ["Grad apps", "pink", [/^(apply|gradapp|gradadmissions)[\w-]*\.[\w.-]+\.edu\//]],
  ["School", "yellow", ["gradescope.com", "classroom.google.com", "instructure.com", /^canvas\./, "blackboard.com", "brightspace.com", "schoology.com", "moodlecloud.com", /^moodle\./, "quizlet.com", "khanacademy.org", "coursera.org", "edx.org", "chegg.com", "turnitin.com", "admin.sli.do", "app.sli.do", "piazza.com", "edstem.org", "overleaf.com"]],
  ["Jobs", "green", ["linkedin.com/jobs", "greenhouse.io", "ashbyhq.com", "lever.co", "icims.com", "myworkdayjobs.com", "smartrecruiters.com", "workllama.com", "simplify.jobs", "joinhandshake.com", "hackerrank.com", /^(careers|jobs)\./]],
  ["Cloud", "grey", ["console.cloud.google.com", "console.aws.amazon.com", "supabase.com", "dash.cloudflare.com", "console.tailscale.com", "login.tailscale.com/admin", "forge.coreweave.com", "vercel.com", "runpod.io", "lambda.ai"]],
  ["GitHub", "purple", ["github.com", "gitlab.com"]],
  ["AI", "orange", ["claude.ai", "claude.com", "anthropic.com", "chatgpt.com", "openai.com", "gemini.google.com", "aistudio.google.com", "stitch.google.com", "perplexity.ai", "cursor.com", "elevenlabs.io"]],
  ["Markets", "blue", CHARTS],
  ["Selling", "orange", ["shopify.com", "etsy.com/your", "sellercentral.amazon.com", "ebay.com/sh", "squareup.com", "dashboard.stripe.com", "quickbooks.intuit.com", "qbo.intuit.com", "xero.com", "gusto.com", "business.google.com"]],
  ["Finance", "green", [...CHARTS, "chase.com", "bankofamerica.com", "wellsfargo.com", "citi.com", "capitalone.com", "usbank.com", "pnc.com", "ally.com", "sofi.com", "discover.com", "americanexpress.com", "fidelity.com", "schwab.com", "vanguard.com", "robinhood.com", "etrade.com", "interactivebrokers.com", "webull.com", "tastytrade.com", "public.com", "wealthfront.com", "betterment.com", "coinbase.com", "kraken.com", "binance.com", "paypal.com", "venmo.com", "wise.com", "creditkarma.com", "ynab.com", "monarchmoney.com", "rocketmoney.com", "turbotax.intuit.com", "irs.gov"]],
  ["Creator tools", "purple", ["studio.youtube.com", "business.facebook.com", "ads.google.com", "analytics.google.com", "search.google.com/search-console", "buffer.com", "hootsuite.com", "later.com", "mailchimp.com", "kit.com", "patreon.com", "capcut.com", "descript.com", "beehiiv.com"]],
  ["Games", "purple", ["steampowered.com", "steamcommunity.com", "epicgames.com", "roblox.com", "itch.io", "gog.com", "xbox.com", "playstation.com", "nintendo.com", "chess.com", "lichess.org", "ign.com", "nexusmods.com", "op.gg"]],
  ["Projects", "cyan", ["atlassian.net", "linear.app", "asana.com", "trello.com", "monday.com", "clickup.com", "basecamp.com"]],
  ["Design", "pink", ["figma.com", "dribbble.com", "behance.net", "canva.com", "framer.com", "sketch.com", "fonts.google.com", "coolors.co", "awwwards.com", "pinterest.com"]],
  ["Code help", "yellow", ["stackoverflow.com", "stackexchange.com", "developer.mozilla.org", "npmjs.com", "pypi.org", "docs.python.org", "readthedocs.io", "react.dev", "devdocs.io"]],
  ["News", "cyan", ["nytimes.com", "bbc.com", "bbc.co.uk", "reuters.com", "apnews.com", "theguardian.com", "washingtonpost.com", "wsj.com", "bloomberg.com", "npr.org", "cnn.com", "economist.com", "news.google.com"]],
  ["Travel", "orange", ["airbnb.com", "booking.com", "expedia.com", "google.com/maps", "google.com/travel", "maps.google.com", "kayak.com", "tripadvisor.com", "united.com", "delta.com", "southwest.com", "amtrak.com"]],
  ["Docs", "blue", ["docs.google.com", "drive.google.com", "app.notion.com", "notion.so", "linear.app"]],
  ["Reading", "orange", ["arxiv.org", "alphaxiv.org", "ssrn.com", "openreview.net", "biorxiv.org", "medrxiv.org", "semanticscholar.org", "scholar.google.com", "doi.org", "sciencedirect.com", "nature.com", "science.org", "springer.com", "wiley.com", "pnas.org", "iopscience.iop.org", "jstor.org", "metr.org", "deepstash.com", "wikipedia.org", "substack.com", "medium.com", "news.ycombinator.com", "youtube.com/watch", "google.com/search"]],
  ["Social", "pink", ["x.com", "linkedin.com", "instagram.com", "facebook.com", "reddit.com", "discord.com", "twitch.tv", "bsky.app", "tiktok.com", "web.whatsapp.com"]],
  ["Shopping", "yellow", ["amazon.com", "ebay.com", "etsy.com", "walmart.com", "target.com", "bestbuy.com", "newegg.com"]],
  ["Entertainment", "red", ["netflix.com", "spotify.com", "hulu.com", "espn.com"]],
  ["Local", "grey", ["localhost", "127.0.0.1"]],
];

// What someone gets who never picked a profile.
const EVERYDAY = ["Mail & Calendar", "Shopping", "Social", "Entertainment", "News", "Travel", "Finance"];
let fallback = EVERYDAY;
const inUse = (title) => (prefs.groups ?? fallback).includes(title);

const SITE_GROUP = new Map(Object.entries(SITES).flatMap(([group, sites]) => sites.map((s) => [s, group])));

// Last resort, for sites on no list. Tested against "host/path title".
const CLUES = [
  ["Reading", /\/doi\/([a-z]+\/)?10\.\d{4}|^\S+ \(PDF\) /],
  ["Jobs", /^\S+\/(careers|jobs)(\/|\s)/],
];
const SIGN_IN = /^(accounts?|auth(n|z|entication|enticate|orize)?\d*(-[\w-]+)?|clerk|id|idp\d*(-[\w-]+)?|identity|login|signin|sso)\.[^.]+\./;

// A built-in group under the name you gave it.
const nameOf = (title) => prefs.names[title] ?? title;
const slug = (title) => title.toLowerCase().replace(/\W+/g, "_"); // "Mail & Calendar" -> mail_calendar, as in _locales
// What the built-in groups are called in the browser's language. Saved as if you had renamed them, and only by a first setup:
// the groups you have keep their names when the browser's language changes, or when an update brings a new one.
const localNames = () => Object.fromEntries(RULES.map(([id]) => [id, say(`group_${slug(id)}`)]).filter(([id, name]) => name && name !== id));

function builtInGroup(tab) {
  const title = matchRules(tab);
  return title && nameOf(title);
}

function matchRules({ url, title = "" }) {
  if (!URL.canParse(url)) return;
  const { hostname, pathname } = new URL(url);
  const text = `${hostname.replace(/^www\./, "")}${pathname} ${title}`;
  const own = RULES.find(([title, , sites]) =>
    inUse(title) && sites.some((s) => {
      if (s instanceof RegExp) return s.test(text);
      const [host, ...path] = s.split("/");
      return (hostname === host || hostname.endsWith(`.${host}`)) && pathname.startsWith(`/${path.join("/")}`);
    }),
  )?.[0];
  if (own || SIGN_IN.test(hostname)) return own;
  for (let h = hostname; h.includes("."); h = h.slice(h.indexOf(".") + 1)) if (SITE_GROUP.has(h)) {
    if (inUse(SITE_GROUP.get(h))) return SITE_GROUP.get(h);
    break;
  }
  return CLUES.find(([title, clue]) => inUse(title) && clue.test(text))?.[0];
}

// learned: what you taught it, { "site/path": { title, color } }. off: groups switched off.
// names: built-in groups you renamed, { Reading: "Papers" }. siteNames: the same for groups named after a site, { youtube: "Videos" }.
// groups: the chosen groups (null = fallback). paused: installed, but setup not finished.
// perSite: group 2+ tabs of one site under the site's name when nothing else matches.
const DEFAULTS = { learned: {}, off: [], perSite: true, groups: null, hadPersonal: false, paused: false, names: {}, siteNames: {} };
const prefs = { ...DEFAULTS };
const ready = chrome.storage.local.get(DEFAULTS).then((saved) => Object.assign(prefs, saved));
chrome.storage.onChanged.addListener((changes) => {
  for (const name in changes) if (name in DEFAULTS) prefs[name] = changes[name].newValue ?? DEFAULTS[name];
});

// On these, one site holds many topics: learn this many path parts (0 = too mixed to learn).
const LEARN_DEPTH = {
  "github.com": 2, "gitlab.com": 2, "reddit.com": 2, "claude.ai": 2, "docs.google.com": 3, "drive.google.com": 3,
  "x.com": 1, "google.com": 0, "youtube.com": 0, "bing.com": 0, "duckduckgo.com": 0,
};

const depthOf = (site) => (Object.hasOwn(LEARN_DEPTH, site) ? LEARN_DEPTH[site] : undefined);

function splitUrl(url) {
  const { protocol, host, pathname } = new URL(url);
  const parts = pathname.replace(/\/u\/\d+(?=\/)/, "").split("/").filter(Boolean);
  if (protocol === "file:") return { site: "file:", parts: parts.slice(0, -1) };
  return /^https?:$/.test(protocol) ? { site: host.replace(/^www\./, ""), parts } : null;
}

// The key a dragged tab is remembered under, or undefined if it can't be learned safely.
function learnKey(url) {
  const at = URL.canParse(url) && splitUrl(url);
  if (!at || at.site === "__proto__") return;
  const depth = at.site === "file:" ? at.parts.length || 1 : depthOf(at.site);
  if (depth === undefined) return at.site;
  if (depth && at.parts.length >= depth) return [at.site, ...at.parts.slice(0, depth)].join("/");
}

// Most specific key first: site/a/b, site/a, site, then parent domains.
function learnedGroup({ url }) {
  const at = URL.canParse(url) && splitUrl(url);
  if (!at) return;
  for (let n = at.parts.length; n >= 0; n--) {
    const key = [at.site, ...at.parts.slice(0, n)].join("/");
    if (Object.hasOwn(prefs.learned, key)) return prefs.learned[key].title;
  }
  for (let h = at.site; h.includes("."); h = h.slice(h.indexOf(".") + 1)) if (prefs.learned[h]) return prefs.learned[h].title;
}

// Some browsers built on Chromium leave this part out. Others have it but refuse every call: see refused() in sort.js.
const SUPPORTED = !!(chrome.tabGroups?.query && chrome.tabs?.group);

const COLORS = ["blue", "red", "yellow", "green", "pink", "purple", "cyan", "orange", "grey"];
// Two titles are one group only if they read the same: C++ is not C#, and one emoji is not another.
const norm = (title) => title.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
const same = (a, b) => !!a && !!b && norm(a) === norm(b);
// Looser, for a site's label against the way its pages spell it: stackoverflow is "Stack Overflow".
const letters = (title) => title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const spells = (title, label) => !!title && !!label && !!letters(label) && letters(title) === letters(label);
const colorFor = (title) => groupColors().get(title) ?? COLORS[[...letters(title)].reduce((n, c) => n + c.codePointAt(0), 0) % COLORS.length];

// "nytimes" from cooking.nytimes.com, "bbc" from bbc.co.uk, "ana" from ana.github.io.
const HOSTED = /\.(github\.io|gitlab\.io|readthedocs\.io|vercel\.app|netlify\.app|pages\.dev|web\.app|blogspot\.com|substack\.com|wordpress\.com)$/;
// "xn--bcher-kva" is how an address spells "b\u00fccher" (punycode, RFC 3492).
function unicode(part) {
  if (!part.startsWith("xn--")) return part;
  const cut = part.lastIndexOf("-");
  const out = cut > 3 ? [...part.slice(4, cut)] : [];
  let [n, i, bias, at] = [128, 0, 72, cut > 3 ? cut + 1 : 4];
  while (at < part.length) {
    const start = i;
    for (let [weight, k] = [1, 36]; ; k += 36) {
      const digit = parseInt(part[at++] ?? "", 36);
      if (Number.isNaN(digit) || i > 2 ** 40) return part.slice(4); // damaged, so leave it as it is
      const value = digit < 10 ? digit + 26 : digit - 10; // a to z, then 0 to 9
      i += value * weight;
      const t = Math.min(Math.max(k - bias, 1), 26);
      if (value < t) break;
      weight *= 36 - t;
    }
    const size = out.length + 1;
    let delta = Math.floor((i - start) / (start ? 2 : 700));
    delta += Math.floor(delta / size);
    for (bias = 0; delta > 455; bias += 36) delta = Math.floor(delta / 35);
    bias += Math.floor((36 * delta) / (delta + 38));
    n += Math.floor(i / size);
    if (n > 0x10ffff) return part.slice(4);
    out.splice(i % size, 0, String.fromCodePoint(n));
    i = (i % size) + 1;
  }
  return out.join("");
}
// A taught site as people would write it.
const keyName = (key) => (key.startsWith("file:") ? key.slice(5).split("/").map(decoded).join("/") || "/" : key.replace(/^[^/]+/, (host) => host.split(".").map(unicode).join(".")));

function siteLabel(site) {
  const host = site.replace(/:\d+$/, "");
  if (!host.includes(".") || /^[\d.]+$/.test(host)) return site;
  if (HOSTED.test(host)) return unicode(host.replace(HOSTED, "").split(".").at(-1));
  const parts = host.split(".");
  return unicode(parts.at(parts.length > 2 && /\.(co|com|ac|gov|gouv|gob|org|edu|net|or|ne|go)\.\w\w$/.test(host) ? -3 : -2));
}
const capital = (s) => s.slice(0, 1).toUpperCase() + s.slice(1);

// The site's name, spelled as the page spells it when its title says so ("Stack Overflow").
function siteTitle({ url, title = "" }) {
  const label = siteLabel(splitUrl(url).site);
  return title.split(/\s+[-|\u2013\u2014\u00b7\u2022:]\s+|\|/).map((s) => s.trim()).find((s) => spells(s, label)) ?? capital(label);
}

// A folder can have a bare % in its name, which isn't valid encoding.
const decoded = (part) => {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
};

// Where the "new group" button files this tab: the key it learns and the group's name.
function newGroupFor(tab) {
  const at = URL.canParse(tab.url) && splitUrl(tab.url);
  if (!at) return;
  if (at.site === "file:") return at.parts.length ? { key: learnKey(tab.url), title: capital(decoded(at.parts.at(-1))) } : undefined;
  const depth = at.site === "google.com" ? 1 : depthOf(at.site); // google.com alone would swallow Mail and Docs
  // These paths on X aren't people.
  if (!depth || !at.parts.length || (at.site === "x.com" && /^(home|explore|notifications|messages|search|settings|compose|i)$/.test(at.parts[0]))) return { key: at.site, title: siteName(at.site) ?? siteTitle(tab), site: !siteName(at.site) };
  const parts = at.parts.slice(0, depth);
  const isId = /^(docs|drive)\.google|^claude/.test(at.site); // their paths are ids, so use the page title
  const title = at.site === "google.com" ? "Google" : isId ? (tab.title ?? "").split(/\s+[-|]\s+/)[0].slice(0, 30) || siteTitle(tab) : parts.at(-1);
  const key = [at.site, ...parts].join("/");
  // A repository called docs isn't the Docs group: use its full name, unless that is where it already goes.
  const taken = [...groupColors().keys()].some((t) => same(t, title)) && !(Object.hasOwn(prefs.learned, key) && same(prefs.learned[key].title, title));
  return { key, title: taken && !isId && parts.length > 1 ? parts.join("/") : title };
}

// The name you gave the group of a site, if you renamed it.
const siteName = (site) => (Object.hasOwn(prefs.siteNames, siteLabel(site)) ? prefs.siteNames[siteLabel(site)] : undefined);

// The group named after a tab's own site. site: true means the title is only the site's label, which the group may spell better.
function siteGroup({ url }) {
  if (!/^https?:/.test(url) || SIGN_IN.test(new URL(url).hostname)) return;
  const { site } = splitUrl(url);
  const title = siteName(site) ?? capital(siteLabel(site));
  return title ? { title, site: !siteName(site) && !/[.:]/.test(title), label: siteLabel(site) } : undefined; // an IP address has only one spelling
}

function placeFor(tab) {
  const title = learnedGroup(tab) ?? builtInGroup(tab);
  return title ? { title } : prefs.perSite ? siteGroup(tab) : undefined;
}
const expectedGroup = (tab) => placeFor(tab)?.title;
const isAt = (title, place) => !!place && (same(title, place.title) || (!!place.site && spells(title, place.title)));

// Groups under the name they are on record with. While you type a new name, or if another group already has it, that is the old one.
const onRecord = (groups, pending = {}) => groups.map((g) => ({ ...g, title: pending[g.id] || g.title }));

const isOff = (title) => prefs.off.some((t) => same(t, title));

function ruleFor(tab) {
  const title = expectedGroup(tab);
  return isOff(title) ? undefined : title;
}

function groupColors() {
  const colors = new Map(RULES.filter(([title]) => inUse(title)).map(([title, color]) => [nameOf(title), color]));
  for (const { title, color } of Object.values(prefs.learned)) if (!colors.has(title)) colors.set(title, color);
  return colors;
}
