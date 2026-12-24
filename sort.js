// Chromium runs this as a service worker. Firefox loads the same files from the manifest.
if (typeof importScripts === "function") {
  importScripts("i18n.js", "sites.js", "rules.js", "profiles.js");
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
async function save(changes) {
  Object.assign(prefs, changes);
  await chrome.storage.local.set(changes);
}

// What was last seen in this browser session, to tell what you just did by hand. Tab and group ids mean nothing in the next one.
//   id: names the session. groups, tabs: where everything was. pending: { group id: the name on record }, for groups whose new
//   name isn't settled. hand: groups you made. passing: tabs the sorter filed only for the page they were on
//   (a search, or a site's own group), so they may move on by themselves.
//   unnamed: { group id: the tabs, and where they were }, for a new group you haven't named yet.
//   owed: { group id: name and color }, for a group in an Opera workspace you aren't in.
//   auto: groups the browser made by itself. Opera puts a link you open in an island with the page it came from.
let seen;
// These outlive the session. mark: the session's id and a picture of the strip, to know it again after the extension reloads.
let mark;
// left: { tab id: site }, tabs you took out of a group. made: built-in groups the sorter has opened.
let left = {};
let made = [];
let pairs = false; // Opera only keeps a group with two tabs or more; known once it lets go of one with a single tab
const loaded = Promise.all([ready, chrome.storage.session.get(["seen", "pairs"]), chrome.storage.local.get({ left: {}, made: [], mark: null })]).then(([, session, local]) => {
  ({ seen, pairs = false } = session);
  ({ left, made, mark } = local);
});

const siteOf = ({ url }) => (URL.canParse(url) ? splitUrl(url)?.site : undefined);
const isLeft = (tab) => !!left[tab.id] && left[tab.id] === siteOf(tab);
const isSearch = ({ url }) => /^https?:\/\/(www\.)?google\.com\/search/.test(url);

// Tabs this extension is moving itself, so they aren't mistaken for your corrections.
const moving = new Map(); // tab id -> when to stop ignoring it
const hush = (ids) => ids.forEach((id) => moving.set(id, Date.now() + 1000));
const isMoving = (id) => (moving.get(id) ?? 0) > Date.now();

// Some browsers offer tabs.group but refuse it in every window, or never answer. The popup says so while this is set.
let patience = 5000;
const REFUSED = /not supported|not implemented|no answer/i;
const refused = (noGroups) => chrome.storage.session.set({ noGroups });
async function group(options) {
  const ids = options.tabIds;
  hush(ids);
  const { noGroups } = await chrome.storage.session.get("noGroups");
  let late = false;
  const asked = chrome.tabs.group(options);
  asked.then(
    (id) => late && enqueue(undefined, () => tidy(id, ids)),
    () => {},
  );
  try {
    const id = await Promise.race([asked, wait(noGroups ? patience / 5 : patience).then(() => ((late = true), Promise.reject(Error("No answer from tabs.group"))))]);
    await refused(false);
    return id;
  } catch (e) {
    // App windows and popups can never group. Only a normal window says something about the browser.
    if (REFUSED.test(e.message) && (await isNormal(ids[0]))) await refused(true);
    throw e;
  } finally {
    hush(ids);
  }
}
const isNormal = async (tabId) => (await chrome.windows.get((await chrome.tabs.get(tabId)).windowId)).type === "normal";

// The browser did group the tabs, but after the job gave up on it: don't leave a nameless group behind.
async function tidy(id, ids) {
  await refused(false);
  const { title } = await chrome.tabGroups.get(id);
  if (!title) await ungroup((await chrome.tabs.query({ groupId: id })).filter((t) => ids.includes(t.id)));
  await remember();
}

// Open a new group with a name. Undefined if the browser won't keep a group of one tab.
async function openGroup(tabIds, windowId, look, isPrivate) {
  const id = await group({ tabIds, createProperties: { windowId } });
  if (tabIds.length < 2 && !(await chrome.tabGroups.get(id).catch(() => null))) return void (await chrome.storage.session.set({ pairs: (pairs = true) }));
  await dress(id, look, isPrivate);
  return id;
}

// Take tabs out of their group and leave them open. A group with no tabs left disappears.
async function ungroup(tabs) {
  const ids = tabs.map((t) => t.id);
  if (!ids.length) return;
  hush(ids);
  await Promise.race([chrome.tabs.ungroup(ids), wait(patience)]);
  hush(ids);
}

// Name a group ourselves, so it isn't mistaken for you renaming it.
const ours = new Map(); // group id -> title
async function dress(id, { title, color }, isPrivate) {
  ours.set(id, title);
  delete seen?.pending[id];
  const rule = RULES.find(([t]) => nameOf(t) === title)?.[0];
  if (rule && !isPrivate && !made.includes(rule)) await chrome.storage.local.set({ made: (made = [...made, rule]) });
  const look = color ? { title, color } : { title };
  if (seen) delete seen.owed?.[id];
  if (!isAway(await chrome.tabGroups.get(id))) return void (await chrome.tabGroups.update(id, look));
  if (!seen || isPrivate) return;
  seen.pending[id] = title; // it goes by its new name from now on, and shows it once you are back there
  seen.owed = { ...seen.owed, [id]: look };
}

// A group in an Opera workspace you aren't in is in no window. Tabs can't join it, and naming it crashes Opera GX 142.
const isAway = (group) => group.windowId === chrome.windows.WINDOW_ID_NONE;
async function payOwed() {
  for (const [id, look] of Object.entries(seen?.owed ?? {})) {
    const there = await chrome.tabGroups.get(+id).catch(() => null);
    if (!there) delete seen.owed[id];
    else if (!isAway(there)) await dress(+id, look);
  }
}

// Nothing about a private window is ever saved or remembered, not even until the browser closes: every query that ends up in
// storage goes through these two. Private tabs are only sorted by the rules there are.
const publicTabs = async (query) => (await chrome.tabs.query(query)).filter((t) => !t.incognito);
const publicGroups = async () => {
  const hidden = new Set((await chrome.windows.getAll()).filter((w) => w.incognito).map((w) => w.id));
  const groups = (await chrome.tabGroups.query({})).filter((g) => !hidden.has(g.windowId));
  if (!groups.some(isAway)) return groups;
  const known = new Set((await publicTabs({})).map((t) => t.groupId)); // no window to tell if it is private, so ask its tabs
  return groups.filter((g) => !isAway(g) || known.has(g.id));
};

// Grouping split-view tabs can crash Chrome (see loilo/auto-group-tabs). Not every browser has split view.
const NO_SPLIT = chrome.tabs.SPLIT_VIEW_ID_NONE ?? -1;
// Groups under the name on record, also in the middle of you typing a new one.
async function openGroups(windowId) {
  const groups = windowId === undefined ? await publicGroups() : await fillable(windowId);
  const typing = groups.filter((g) => naming.has(g.id) && ours.get(g.id) !== g.title && seen?.groups[g.id]).map((g) => [g.id, seen.groups[g.id].title]);
  return onRecord(groups, { ...Object.fromEntries(typing), ...seen?.pending });
}

// Zen also lists its folders, which pin what you put in them, and the groups of spaces you aren't in. Neither has a tab we could
// see and move here, and a tab added to one would vanish from view. In other browsers every group has such a tab.
async function fillable(windowId) {
  const used = new Set((await chrome.tabs.query({ windowId, pinned: false })).map((t) => t.groupId));
  return (await chrome.tabGroups.query({ windowId })).filter((g) => used.has(g.id) && !isAway(g));
}

// In a group the browser made by itself, and nobody named: as good as loose.
const isAuto = ({ groupId }) => !!seen?.auto?.includes(groupId);

const isWhole = (tab) => (tab.splitViewId ?? NO_SPLIT) === NO_SPLIT;

// With tabId, places only that tab; a new group also takes its loose matches in the same window.
// With only, fills just the groups with those titles.
async function sortTabs(tabId, only) {
  await ready;
  if (prefs.paused) return;
  const windows = await chrome.windows.getAll({ populate: true, windowTypes: ["normal"] });
  for (const win of windows) {
    const loose = win.tabs.filter(
      (t) =>
        (t.groupId === -1 || t.id === tabId || isAuto(t)) &&
        !t.pinned &&
        !isLeft(t) &&
        isWhole(t),
    );
    const groups = await openGroups(win.id);
    const wanted = new Map();
    for (const t of loose) {
      const place = placeFor(t);
      if (place && !isOff(place.title)) wanted.set(place.title, { place, tabs: [...(wanted.get(place.title)?.tabs ?? []), t] });
    }
    for (const [title, { place, tabs }] of wanted) {
      const tabIds = tabs.map((t) => t.id);
      if (tabId && !tabIds.includes(tabId)) continue;
      if (only && !only.some((t) => same(t, title))) continue;
      const existing = groups.find((g) => isAt(g.title, place));
      // One tab is enough for a site you taught. Otherwise a group takes two, and a tab that had to leave its old one goes loose.
      if (!existing && tabIds.length < 2 && (pairs || !learnedGroup(tabs[0]))) {
        if (tabId && tabs[0].groupId !== -1 && !isAuto(tabs[0])) await ungroup(tabs);
        continue;
      }
      const look = { title: place.site ? siteTitle(tabs[0]) : title, color: colorFor(title) };
      const job = existing ? group({ groupId: existing.id, tabIds: tabId ? [tabId] : tabIds }) : openGroup(tabIds, win.id, look, win.incognito);
      const groupId = await job.catch((e) => {
        if (!REFUSED.test(e.message)) throw e;
        return null;
      });
      if (groupId === null) break; // this window won't group, so leave the rest of it alone
      if (groupId === undefined) continue;
      if (!win.incognito) seen?.passing.push(...tabs.filter((t) => (isSearch(t) || place.label) && (!existing || !tabId || t.id === tabId)).map((t) => t.id));
    }
  }
  await remember();
}

// The popup's choice: file a tab, and its site from now on, under a group. No title = a new group for the site.
// Given one tab, its site's other tabs in the window come along. Given a list, exactly those tabs move, and the first one names a new group.
async function assign(step, which, title) {
  const listed = Array.isArray(which);
  const asked = listed ? (await Promise.all(which.map((id) => chrome.tabs.get(id).catch(() => null)))).filter(Boolean) : [await chrome.tabs.get(which)];
  const picked = asked.filter((t) => !t.pinned && isWhole(t) && t.windowId === asked[0].windowId);
  const [tab] = picked;
  if (!tab) return;
  const fresh = newGroupFor(tab);
  const make = !title;
  title ??= fresh?.title;
  if (!title) return;
  if (tab.incognito) return assignPrivately(picked, title);
  const keys = new Map(); // site -> one of its tabs
  for (const t of picked) {
    const key = make && t === tab ? fresh.key : learnKey(t.url);
    if (key && !keys.has(key)) keys.set(key, t);
  }
  const [key] = keys.keys();
  const n = picked.length;
  step.label = n > 1 ? sayN(make ? "made_from" : "moved_tabs", n, title) : make ? say("made", title) : key ? say("moved", keyName(key), title) : say("moved_tab", title);
  const color = colorFor(title);
  let tabIds = picked.map((t) => t.id);
  if (!listed && key) {
    const tabs = await chrome.tabs.query({ windowId: tab.windowId, pinned: false });
    tabIds = tabs.filter((t) => t.id === tab.id || (isWhole(t) && !isLeft(t) && [learnKey(t.url), newGroupFor(t)?.key].includes(key))).map((t) => t.id);
  }
  const existing = (await openGroups(tab.windowId)).find((g) => isAt(g.title, { title, site: make && fresh.site }));
  // Move first: if the browser refuses, nothing is remembered either.
  if (existing) await group({ groupId: existing.id, tabIds });
  else if (!(await openGroup(tabIds, tab.windowId, { title, color }))) step.note = say("opens_later", title);
  if (!keys.size) return;
  const learned = without(prefs.learned, keys);
  prefs.learned = learned;
  for (const [k, t] of keys) if (!same(learnedGroup(t) ?? builtInGroup(t), title)) learned[k] = { title, color };
  await save({ learned, off: prefs.off.filter((t) => !isAt(t, { title, site: make })) });
}
const without = (all, keys) => Object.fromEntries(Object.entries(all).filter(([key]) => !keys.has(key)));

// In a private window only these tabs move, and nothing is kept: not their sites, not a step to undo.
async function assignPrivately(tabs, title) {
  const { windowId } = tabs[0];
  const existing = (await openGroups(windowId)).find((g) => same(g.title, title));
  const tabIds = tabs.map((t) => t.id);
  if (existing) await group({ groupId: existing.id, tabIds });
  else await openGroup(tabIds, windowId, { title, color: colorFor(title) }, true);
}

async function tabsIn(title) {
  const groups = (await openGroups()).filter((g) => same(g.title, title));
  return (await Promise.all(groups.map((g) => chrome.tabs.query({ groupId: g.id, pinned: false })))).flat();
}

// Switch a group off. With forget, also drop the sites taught to it, so it's gone for good.
async function removeGroup(step, title, forget) {
  step.label = say(forget ? "deleted" : "switched_off", title);
  const tabs = await tabsIn(title);
  if (forget) prefs.siteNames = Object.fromEntries(Object.entries(prefs.siteNames).filter(([, name]) => !same(name, title)));
  if (forget) prefs.learned = Object.fromEntries(Object.entries(prefs.learned).filter(([, v]) => !same(v.title, title)));
  const off = [...prefs.off];
  const add = (name) => off.some((t) => same(t, name)) || off.push(name);
  if (groupColors().has(title)) add(title);
  // Tabs you put here from other sites just stay out; only the site this group is named after is switched off with it.
  const others = {};
  for (const t of tabs) {
    const place = placeFor(t);
    if (place && isAt(title, place)) add(place.title);
    else if (place?.label) others[t.id] = siteOf(t);
  }
  if (forget && off.length > prefs.off.length) step.note = say("stays_off");
  await save({ learned: prefs.learned, siteNames: prefs.siteNames, off });
  await setLeft({ ...left, ...others });
  await ungroup(tabs);
}

// Give a group a new name everywhere: open groups, taught sites, switched-off groups and built-in rules.
async function renameGroup(step, old, title) {
  step.label = say("renamed", old, title);
  step.rename = { from: old, to: title };
  const swap = (t) => (same(t, old) ? title : t);
  const learned = Object.fromEntries(Object.entries(prefs.learned).map(([key, v]) => [key, { ...v, title: swap(v.title) }]));
  const names = { ...prefs.names };
  for (const [id] of RULES) if (inUse(id) && same(nameOf(id), old)) names[id] = title;
  const siteNames = Object.fromEntries(Object.entries(prefs.siteNames).map(([label, name]) => [label, swap(name)]));
  // A group named after its site: keep the new name for that site, whichever of its pages come next.
  for (const t of await tabsIn(old)) {
    const place = placeFor(t);
    if (place?.site && isAt(old, place)) siteNames[place.label] = title;
  }
  const open = (await openGroups()).filter((g) => same(g.title, old));
  await save({ learned, names, siteNames, off: prefs.off.filter((t) => !same(t, title)).map(swap) });
  for (const g of open) await dress(g.id, { title });
}

async function forgetSite(step, key) {
  const { [key]: lesson, ...learned } = prefs.learned;
  if (!lesson) return;
  step.label = say("forgot", keyName(key));
  const tabs = (await tabsIn(lesson.title)).filter((t) => [learnKey(t.url), newGroupFor(t)?.key].includes(key));
  await save({ learned });
  await ungroup(tabs);
}

// Everything the popup and setup page can ask for. Each fills in step.label, the words shown beside Undo.
const ACTIONS = {
  assign: (step, tabs, { title }) => assign(step, tabs, title), // a tab or a list of them; no title = a new group for the site
  rename: (step, old, { title }) => renameGroup(step, old, title),
  remove: (step, title, { forget }) => removeGroup(step, title, forget),
  forget: forgetSite,
  async on(step, title) {
    step.label = say("switched_on", title);
    await save({ off: prefs.off.filter((t) => !same(t, title)) });
    // Back to how it was when it was switched off, with the tabs you had put there yourself.
    const steps = await readHistory();
    const last = steps.find((s) => s.session === seen?.id && s.label === say("switched_off", title));
    if (last) {
      await putBack(last, steps).catch(console.warn);
      await chrome.storage.local.set({ history: steps });
    }
    await sortTabs();
  },
  async perSite(step, perSite) {
    step.label = say(perSite ? "repeat_on" : "repeat_off");
    await save({ perSite });
    if (perSite) await sortTabs();
  },
  async sort(step) {
    step.label = say("sorted");
    await setLeft({});
    await sortTabs();
  },
  async setup(step, groups) {
    step.label = say("finished_setup");
    // A chosen group is on again. Others stay switched off or deleted.
    const off = prefs.off.filter((t) => !(groups ?? fallback).some((id) => same(nameOf(id), t)));
    await choose({ groups, off });
  },
  async restore(step, settings) {
    step.label = say("imported");
    await choose(settings);
  },
  async reset(step) {
    step.label = say("started_over");
    await save({ ...DEFAULTS, groups: EVERYDAY, names: localNames(), paused: true, hadPersonal: prefs.hadPersonal || prefs.groups === null });
    await chrome.tabs.create({ url: "welcome.html" });
  },
};

// Take on new settings. Built-in groups the sorter opened that are no longer chosen are broken up; the ones you made stay.
async function choose(settings) {
  const before = RULES.filter(([id]) => inUse(id)).map(([id]) => [id, nameOf(id)]);
  await save({ ...settings, paused: false, hadPersonal: prefs.hadPersonal || prefs.groups === null });
  for (const [id, name] of before) {
    if (inUse(id) || !made.includes(id)) continue;
    for (const g of (await openGroups()).filter((g) => same(g.title, name) && !seen.hand.includes(g.id)))
      await ungroup((await chrome.tabs.query({ groupId: g.id })).filter((t) => !same(learnedGroup(t), name)));
  }
  await sortTabs();
}

const setLeft = (now) => chrome.storage.local.set({ left: (left = now) });

// One job at a time, so tabs loading together can't each create the same group.
let queue = Promise.resolve();
const enqueue = (tabId, job = () => sortTabs(tabId)) =>
  (queue = queue
    .then(() => loaded)
    .then(job)
    .catch((e) => {
      // Chrome refuses tab edits during a drag; try again once it may be over.
      if (/dragging/.test(e.message)) setTimeout(() => enqueue(tabId, job), 500);
      else console.warn(e);
    }));

// --- Undo ---
// A step holds the settings from before a change and where each tab it touched was before and after. No addresses or
// page titles, except the sites taught to it. Undoing a step also undoes the newer ones, so settings always go back to
// a state that really existed. Tabs you closed or moved since are left alone.
const KEPT = 10;
const readHistory = async () => (await chrome.storage.local.get({ history: [] })).history;

async function snapshot() {
  const now = { groups: {}, tabs: {} };
  for (const { id, title, color, collapsed, windowId } of await publicGroups()) now.groups[id] = { title, color, collapsed, windowId };
  const add = (t) => (now.tabs[t.id] = { group: t.groupId, window: t.windowId, index: t.index });
  (await publicTabs({})).forEach(add);
  // In Zen a query leaves out the tabs of other spaces, but asking for one by its number still finds it.
  for (const id in seen?.tabs) {
    const away = !now.tabs[id] && (await chrome.tabs.get(+id).catch(() => null));
    if (away && !away.incognito) add(away);
  }
  return now;
}

// Window, group and tab numbers in strip order: no names, no addresses. Our own pages close on a reload, so they don't count.
async function picture() {
  const tabs = (await publicTabs({})).filter((t) => !(t.pendingUrl || t.url || "").startsWith(chrome.runtime.getURL("")));
  return tabs.sort((a, b) => a.windowId - b.windowId || a.index - b.index).map((t) => `${t.windowId}/${t.groupId}/${t.id}`).join(" ");
}

// After a reload or update the browser is still the same, so old steps can still find their tabs. Trust that only if every tab
// is where it was. Firefox counts tabs from 1 each time it starts, so there a group has to match as well.
async function sameBrowser() {
  if (!mark?.strip || mark.strip !== (await picture())) return false;
  return mark.strip.split(" ").some((t) => +t.split("/")[1] !== -1 || +t.split("/")[2] > 1e5);
}

async function remember() {
  const now = await snapshot();
  const { pending = {}, owed = {}, hand = [], passing = [], unnamed = {}, auto = [], id = crypto.randomUUID() } = seen ?? {};
  const here = (ids, all) => [...new Set(ids)].filter((id) => all[id]);
  for (const [g, { title }] of Object.entries(now.groups)) {
    // You're still typing this group's new name: the old one stays on record until you're done.
    const old = seen?.groups[g]?.title;
    if (naming.has(+g) && old !== undefined && old !== title && ours.get(+g) !== title) pending[g] ??= old;
    if (g in pending) now.groups[g].title = pending[g];
  }
  for (const list of [pending, owed, unnamed]) for (const g in list) if (!now.groups[g]) delete list[g];
  seen = { ...now, id, pending, owed, unnamed, hand: here(hand, now.groups), auto: here(auto, now.groups).filter((g) => !now.groups[g].title), passing: here(passing, now.tabs).filter((t) => now.tabs[t].group !== -1) };
  await chrome.storage.session.set({ seen });
  const strip = await picture();
  if (mark?.id !== id || mark.strip !== strip) await chrome.storage.local.set({ mark: (mark = { id, strip }) });
  const stay = Object.entries(left).filter(([t]) => now.tabs[t]?.group === -1);
  await drawBadge();
  if (stay.length !== Object.keys(left).length) await setLeft(Object.fromEntries(stay));
}

// A check mark for a moment after learning. Until setup is finished, a reminder.
let learnedNow = false;
const drawBadge = () => chrome.action.setBadgeText({ text: learnedNow ? "\u2713" : prefs.paused ? "!" : "" });

// Tab ids in strip order, per window.
function strips({ tabs }) {
  const out = {};
  for (const [id, { window }] of Object.entries(tabs).sort(([, a], [, b]) => a.index - b.index)) (out[window] ??= []).push(+id);
  return out;
}

// The same text for the same settings, whatever order they were saved in.
const flat = (value) => JSON.stringify(value, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));

// Chrome refuses tab edits during a drag, so keep trying for a while. False if the job failed in the end.
async function patiently(job) {
  for (let tries = 0; ; tries++) {
    try {
      return (await job()) ?? true;
    } catch (e) {
      if (!/dragging/.test(e.message) || tries > 20) return console.warn(e), false;
      await wait(500);
    }
  }
}

// Run a job and keep a step for it. For changes you made by hand, byHand turns the snapshot back to before them.
async function undoable(job, byHand) {
  const old = structuredClone(prefs);
  const [before, leftBefore] = [await snapshot(), left];
  byHand?.(before);
  const step = {};
  await patiently(() => job(step));
  const after = await snapshot();
  const tabs = Object.entries(after.tabs)
    .filter(([id, to]) => before.tabs[id] && before.tabs[id].group !== to.group)
    .map(([id, { group, window }]) => ({ id: +id, from: { group: before.tabs[id].group, window: before.tabs[id].window }, to: { group, window } }));
  const renamed = Object.keys(before.groups).filter((id) => after.groups[id] && after.groups[id].title !== before.groups[id].title);
  const changed = flat(old) !== flat(prefs);
  if (step.label && (changed || tabs.length || renamed.length)) {
    const groups = Object.fromEntries([...new Set([...tabs.map((t) => t.from.group), ...renamed.map(Number)])].filter((id) => before.groups[id]).map((id) => [id, before.groups[id]]));
    const [was, is] = [strips(before), strips(after)];
    const order = byHand ? {} : Object.fromEntries(Object.keys(was).filter((w) => is[w] && was[w].join() !== is[w].join()).map((w) => [w, [was[w], is[w]]]));
    Object.assign(step, { id: crypto.randomUUID(), at: Date.now(), session: seen?.id, left: leftBefore, prefs: old, tabs, groups, renamed: renamed.map((id) => ({ id: +id, to: after.groups[id].title })), order });
    await chrome.storage.local.set({ history: [step, ...(await readHistory())].slice(0, KEPT) });
  }
  await remember();
}

// Returns the words for the popup, which must be true of the open tabs too.
async function undo(id) {
  const steps = await readHistory();
  const n = steps.findIndex((s) => s.id === id);
  if (n < 0) return "";
  const undone = steps.slice(0, n + 1);
  const known = (step) => !!seen && step.session === seen.id;
  const lost = undone.filter((s) => !known(s));
  const filed = lost.length ? await tabsByRule() : [];
  await save({ ...DEFAULTS, ...steps[n].prefs });
  let exact = true;
  for (const step of undone) {
    if (known(step)) exact = (await patiently(() => putBack(step, steps))) === true && exact;
    // Groups the browser opened under the new name since, or whose old number is no longer known.
    const names = step.rename ? [step.rename] : known(step) ? [] : step.renamed.map((r) => ({ from: step.groups[r.id]?.title, to: r.to }));
    for (const name of names) exact = (await patiently(() => nameBack(name))) !== false && exact;
  }
  await chrome.storage.local.set({ history: steps.slice(n + 1) });
  if (known(steps[n])) await setLeft(steps[n].left);
  if (lost.length && !prefs.paused) await patiently(() => refile(filed, lost.flatMap((s) => Object.values(s.groups).map((g) => g.title))));
  await remember();
  return say(lost.length ? "undone_settings" : exact ? "undone" : "undone_partly");
}

// Open groups with the new name get the old one again, or join the group that already has it.
async function nameBack({ from, to }) {
  if (!from) return;
  for (const g of (await openGroups()).filter((g) => same(g.title, to))) {
    const twin = !isAway(g) && (await openGroups(g.windowId)).find((t) => t.id !== g.id && same(t.title, from));
    const tabIds = twin ? (await chrome.tabs.query({ groupId: g.id })).filter(isWhole).map((t) => t.id) : [];
    if (tabIds.length) await group({ groupId: twin.id, tabIds });
    else if (!twin) await dress(g.id, { title: from });
  }
}

// Tabs that are in the group the settings of this moment put them in, so not ones you filed somewhere else.
async function tabsByRule() {
  const titles = new Map((await openGroups()).map((g) => [g.id, g.title]));
  return (await publicTabs({})).filter((t) => isWhole(t) && titles.has(t.groupId) && isAt(titles.get(t.groupId), placeFor(t))).map((t) => ({ id: t.id, group: t.groupId }));
}

// For steps from before the browser restarted: tab numbers mean nothing now, so go by the rules. Tabs the undone settings had
// filed leave a group that is no longer theirs, and then the restored groups are filled again.
async function refile(filed, titles) {
  const open = new Map((await openGroups()).map((g) => [g.id, g.title]));
  const here = new Map(filed.map((t) => [t.id, t.group]));
  const leaving = [];
  for (const t of await publicTabs({})) {
    // A renamed group may have joined its twin, so look at the group's name now.
    if (!here.has(t.id) || !open.has(t.groupId)) continue;
    const place = placeFor(t);
    if (place && !isOff(place.title) && isAt(open.get(t.groupId), place)) continue;
    leaving.push(t);
    if (place) titles.push(place.title);
  }
  await ungroup(leaving);
  await sortTabs(undefined, titles);
}

// True if every tab and group could go back.
async function putBack({ tabs, groups, renamed, order }, steps) {
  const windows = await chrome.windows.getAll({ populate: true, windowTypes: ["normal"] });
  const live = new Map(windows.flatMap((w) => w.tabs).map((t) => [t.id, t]));
  // Exact positions only make sense if no tab was opened or reordered since.
  const exact = windows.filter((w) => order[w.id] && w.tabs.map((t) => t.id).join() === order[w.id][1].filter((id) => live.has(id)).join());

  let all = true;
  for (const { id, to } of renamed) {
    const now = await chrome.tabGroups.get(id).catch(() => null);
    if (now?.title === to) await dress(id, groups[id]);
    else if (now?.title !== groups[id].title) all = false;
  }
  const places = new Map(); // old group id -> tab ids
  for (const { id, from, to } of tabs) {
    const tab = live.get(id);
    if (!tab || tab.pinned || !isWhole(tab) || tab.groupId !== to.group || tab.windowId !== to.window || !windows.some((w) => w.id === from.window)) {
      all = false;
      continue;
    }
    if (from.window !== tab.windowId) {
      hush([id]);
      await chrome.tabs.move(id, { windowId: from.window, index: -1 });
    }
    places.set(from.group, [...(places.get(from.group) ?? []), id]);
  }
  await ungroup((places.get(-1) ?? []).map((id) => live.get(id)));
  places.delete(-1);
  const folded = [];
  for (const [old, tabIds] of places) {
    const was = groups[old];
    const away = isAway(was); // it was in another Opera workspace, where no group can be opened from here
    const open = away ? (await publicGroups()).filter((g) => !isAway(g)) : await openGroups(was.windowId);
    const existing = open.find((g) => g.id === old) ?? (away ? undefined : open.find((g) => same(g.title, was.title)));
    const id = existing ? await group({ groupId: existing.id, tabIds }) : away ? undefined : await openGroup(tabIds, was.windowId, was);
    if (id === undefined) {
      all = false;
      continue;
    }
    if (was.collapsed && !existing) folded.push(id);
    if (id !== old) renumber(steps, old, id);
  }
  for (const w of exact) await reorder(w.id, order[w.id][0].filter((id) => live.has(id))).catch(console.warn);
  for (const id of folded) if (!(await chrome.tabs.query({ groupId: id, active: true })).length) await chrome.tabGroups.update(id, { collapsed: true });
  return all;
}

// A restored group gets a new id, and older steps may still name the old one.
function renumber(steps, old, id) {
  for (const { tabs, groups, renamed } of steps) {
    for (const place of tabs.flatMap((t) => [t.from, t.to])) if (place.group === old) place.group = id;
    for (const r of renamed) if (r.id === old) r.id = id;
    if (groups[old]) {
      groups[id] = groups[old];
      delete groups[old];
    }
  }
}

// Left to right, one loose tab or one whole group at a time, so nothing ever lands inside a group.
async function reorder(windowId, ids) {
  const groupOf = new Map((await chrome.tabs.query({ windowId })).map((t) => [t.id, t.groupId]));
  const place = async (id, index) => {
    if ((await chrome.tabs.get(id)).index === index) return;
    hush([id]);
    await chrome.tabs.move(id, { index });
  };
  for (let i = 0; i < ids.length; ) {
    const g = groupOf.get(ids[i]);
    if (g === -1) {
      await place(ids[i], i++);
      continue;
    }
    const members = ids.filter((id) => groupOf.get(id) === g);
    if (members.some((id, n) => ids[i + n] !== id)) return;
    const first = Math.min(...(await chrome.tabs.query({ groupId: g })).map((t) => t.index));
    if (first !== i) {
      hush(members);
      await chrome.tabGroups.move(g, { index: i });
    }
    for (const id of members) await place(id, i++);
  }
}

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason !== "install") return; // after an update, everything stays where it is
  // Nothing moves until they've picked a profile.
  await chrome.storage.local.set({ paused: true, groups: EVERYDAY, names: localNames() });
  await chrome.action.setBadgeText({ text: "!" });
  await chrome.tabs.create({ url: "welcome.html" });
});
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const name = Object.keys(ACTIONS).find((k) => k in message);
  // The popup in a private window may only touch that window.
  const privately = { remove: async () => ungroup(await chrome.tabs.query({ groupId: message.group })), rename: () => dress(message.group, message, true), assign: () => assign({}, message.assign, message.title) };
  const job = message.private && name in privately ? privately[name] : !SUPPORTED ? () => {} : message.undo ? () => undo(message.undo) : name && (() => undoable((step) => ACTIONS[name](step, message[name], message)));
  if (!job) return;
  enqueue(undefined, job).then((said) => reply(message.undo ? (said ?? "") : true));
  return true; // reply later
});

// Without tab groups there is nothing to listen for; the popup and setup page explain.
const on = (event, listener) => SUPPORTED && event.addListener(listener);

// A new browser session starts with nothing seen yet.
const start = () =>
  enqueue(undefined, async () => {
    if (!seen) {
      if (await sameBrowser()) seen = { ...(await snapshot()), id: mark.id, pending: {} };
      return remember();
    }
    await drawBadge();
    for (const id in seen.pending) if (!naming.has(+id) && !seen.owed?.[id]) wasNamed(+id); // the worker stopped while you typed
  });
if (SUPPORTED) start();
// Tab ids start over with the browser.
on(chrome.runtime.onStartup, () =>
  enqueue(undefined, async () => {
    await setLeft({});
    if (seen) seen.id = crypto.randomUUID();
    await remember();
  }),
);

const slow = new Map(); // tab id -> timer, for a page that never finishes loading
on(chrome.tabs.onUpdated, (tabId, change, tab) => {
  if (change.pinned === false) return enqueue(tabId);
  if (!change.status) return;
  clearTimeout(slow.get(tabId));
  slow.delete(tabId);
  if (change.status === "complete") return arrived(tabId, tab);
  slow.set(tabId, setTimeout(async () => slow.delete(tabId) && arrived(tabId, await chrome.tabs.get(tabId)), 3000));
});

async function arrived(tabId, tab) {
  await loaded;
  if (left[tabId] && !isLeft(tab)) {
    const { [tabId]: gone, ...rest } = left; // it went to another site, so it can be sorted again
    await setLeft(rest);
  }
  const place = placeFor(tab);
  if (!place || isOff(place.title)) return;
  if (tab.groupId !== -1) {
    // A tab filed as a search page, or in a group that is only for its last site, may move on. Any other stays where it is.
    const [current] = onRecord([await chrome.tabGroups.get(tab.groupId).catch(() => ({}))], seen?.pending);
    if (!current.title) return enqueue(undefined, async () => isAuto(await chrome.tabs.get(tabId)) && sortTabs(tabId));
    if (isAt(current.title, place)) return;
    const others = (await chrome.tabs.query({ groupId: tab.groupId })).filter((t) => t.id !== tabId);
    const oneSite = others.length > 0 && others.every((t) => isAt(current.title, siteGroup(t)));
    if (!seen?.passing.includes(tabId) && !(oneSite && !groupColors().has(current.title))) return;
  }
  enqueue(tabId);
}

on(chrome.tabs.onRemoved, async (tabId) => {
  went(tabId);
  await loaded;
  moving.delete(tabId);
  const { [tabId]: gone, ...rest } = left;
  if (gone) await setLeft(rest);
  lookSoon();
});

// --- Learning: when you drag a tab, or several you selected, into a group, remember their sites. ---
const created = new Map(); // links opened from a grouped tab start in that group; that isn't you moving them
let look;
const dragged = new Set();
const pulled = new Set();
const selected = new Set(); // which of the dragged ones were selected as they moved
on(chrome.tabs.onCreated, (tab) => {
  created.set(tab.id, { at: Date.now(), opener: tab.openerTabId });
  setTimeout(() => created.delete(tab.id), 3000);
  lookSoon();
});
// Know where tabs are before you drag one, but never look in the middle of a drag.
const lookSoon = () => {
  clearTimeout(look);
  look = setTimeout(() => enqueue(undefined, async () => dragged.size || pulled.size || (await payOwed(), await remember())), 1000);
};
on(chrome.tabs.onMoved, lookSoon);
on(chrome.tabs.onActivated, ({ tabId }) => seen && !seen.tabs[tabId] && lookSoon()); // you went to another space in Zen
on(chrome.tabs.onAttached, lookSoon);

// Tabs that just changed group or closed, and if that was our doing.
const departed = new Map();
function went(id) {
  const now = { at: Date.now(), ours: isMoving(id) };
  departed.set(id, now);
  setTimeout(() => departed.get(id) === now && departed.delete(id), 3000);
}
// Opera breaks up a group with one tab left in it. That tab went loose because another one left, not because you took it out:
// the other one closed, is in another group or window now, or was moved by us, at the very same time.
function isLeftover(id, then, now) {
  const was = then?.tabs[id];
  if (!was || was.group === -1 || now.groups[was.group] || !departed.has(id)) return false;
  return Object.entries(then.tabs).some(([mate, { group, window }]) => {
    const left = +mate !== id && group === was.group && departed.get(+mate);
    if (!left || Math.abs(left.at - departed.get(id).at) > 200) return false;
    return left.ours || now.tabs[mate]?.group !== -1 || now.tabs[mate].window !== window;
  });
}

let settle;
let earlier; // how things were before the first of these
on(chrome.tabs.onUpdated, async (tabId, change, tab) => {
  if (change.groupId === undefined || tab.incognito) return;
  went(tabId);
  if (isMoving(tabId)) return;
  if (tab.pinned && change.groupId !== -1) return; // into a folder in Zen: groups never hold a pinned tab
  const born = created.get(tabId);
  if (born && change.groupId !== -1) {
    if (Date.now() - born.at < 500) return;
    const opener = born.opener !== undefined && (await chrome.tabs.get(born.opener).catch(() => null));
    if (opener && opener.groupId === change.groupId) return;
  }
  if (seen) seen.passing = seen.passing.filter((id) => id !== tabId);
  if (!dragged.size && !pulled.size) earlier = seen;
  (change.groupId === -1 ? pulled : dragged).add(tabId);
  if (tab.highlighted) selected.add(tabId);
  clearTimeout(settle);
  settle = setTimeout(() => {
    const [moved, all, then, chosen] = [[...dragged], [...pulled], earlier, new Set(selected)];
    dragged.clear();
    pulled.clear();
    selected.clear();
    enqueue(undefined, async () => {
      const now = await snapshot();
      const over = all.filter((id) => isLeftover(id, then, now));
      const out = all.filter((id) => !over.includes(id));
      if (moved.length === 1) await learn(moved, then, over);
      else if (moved.length) await learnSeveral(moved, then, chosen, over);
      else if (then) await ungrouped(out, then);
      // What you took out of a group stays out. A tab that closed or went to another window doesn't count.
      const tabs = (await publicTabs({ pinned: false })).filter((t) => out.includes(t.id) && t.groupId === -1 && siteOf(t) && then?.tabs[t.id]?.window === t.windowId);
      if (tabs.length) await setLeft({ ...left, ...Object.fromEntries(tabs.map((t) => [t.id, siteOf(t)])) });
      await remember();
    });
  }, 400);
});

// You broke up a whole group with the browser's own menu. Its tabs stay loose; keep a step so it can come back.
async function ungrouped(ids, then) {
  const now = await snapshot();
  const tabs = ids.filter((id) => now.tabs[id]?.group === -1 && now.tabs[id].window === then.tabs[id]?.window);
  for (const g of new Set(tabs.map((id) => then.tabs[id].group))) {
    if (now.groups[g] || !then.groups[g]) continue;
    await undoable(
      (step) => (step.label = then.groups[g].title ? say("ungrouped", then.groups[g].title) : say("ungrouped_one")),
      (before) => {
        before.groups[g] = then.groups[g];
        for (const id of tabs) if (then.tabs[id].group === g) before.tabs[id] = then.tabs[id];
      },
    );
  }
}

const naming = new Map(); // group id -> timer, while you type its name
const wasNamed = (id) => {
  clearTimeout(naming.get(id)); // the title updates on every keystroke
  naming.set(id, setTimeout(() => enqueue(undefined, () => named(id)), 1500));
};
on(chrome.tabGroups?.onUpdated, (g) => {
  if (seen?.owed?.[g.id]) return lookSoon(); // still under its old name, in a workspace you came back to
  // A cleared name still counts as the old one until there's a new one.
  if (!g.title) return void (seen?.groups[g.id]?.title && (seen.pending[g.id] ??= seen.groups[g.id].title));
  const first = !naming.has(g.id);
  wasNamed(g.id);
  const old = seen?.groups[g.id]?.title;
  if (!first || old === undefined || old === g.title || ours.get(g.id) === g.title) return;
  seen.pending[g.id] ??= old; // hold on to the old name, even if the worker stops
  chrome.storage.session.set({ seen });
});
on(chrome.tabGroups?.onCreated, ({ id, title }) => {
  const links = [...created].filter(([, { at }]) => Date.now() - at < 200);
  enqueue(undefined, async () => {
    if (!(await publicGroups()).some((g) => g.id === id)) return;
    if (!title && !ours.has(id)) {
      // Nobody can open a link and group it with its page that fast by hand.
      const ids = (await chrome.tabs.query({ groupId: id })).map((t) => t.id);
      const auto = links.some(([tab, { opener }]) => ids.includes(tab) && ids.includes(opener));
      if (seen) auto ? (seen.auto ??= []).push(id) : seen.hand.push(id);
    }
    await remember();
  });
});

// Another group already goes by this name.
async function isTaken(title, id, old) {
  const names = [...(await openGroups()).filter((g) => g.id !== id).map((g) => g.title), ...groupColors().keys(), ...Object.values(prefs.siteNames)];
  return !same(title, old) && names.some((t) => same(t, title) && !same(t, old));
}

async function named(id) {
  const { title } = (await publicGroups()).find((g) => g.id === id) ?? {};
  if (!title) return void naming.delete(id);
  const old = id in seen.pending ? seen.pending[id] : seen.groups[id]?.title; // empty or missing: it had no name yet
  const mine = ours.get(id) === title || !(await chrome.tabs.query({ groupId: id, pinned: false })).length; // or a folder in Zen
  ours.delete(id);
  naming.delete(id);
  if (mine || title === old) delete seen.pending[id];
  else {
    // Two groups under one name would share their sites from then on. Wait for a name of its own; you may still be typing.
    const taken = await isTaken(title, id, old);
    if (taken) seen.pending[id] = old ?? "";
    if (seen.unnamed[id]) {
      const { ids, then } = seen.unnamed[id];
      if (!taken) delete seen.unnamed[id];
      await learn(ids, then);
    } else if (old && !taken) {
      seen.pending[id] = old;
      await undoable(
        (step) => renameGroup(step, old, title),
        (before) => (before.groups[id].title = old),
      );
    }
    if (!taken) delete seen.pending[id];
  }
  await remember();
}

// Several tabs changed group at once. That is you only if you had them all selected. A group with a name and no other tabs in it
// is a whole group on the move or being restored, and says nothing about its sites.
async function learnSeveral(ids, then, selected, over) {
  const tabs = (await Promise.all(ids.map((id) => chrome.tabs.get(id).catch(() => null)))).filter((t) => t && t.groupId !== -1);
  // Opera says highlighted: false on every tab it describes, but a query for them does find the selected ones.
  for (const t of await chrome.tabs.query({ highlighted: true })) selected.add(t.id);
  if (!tabs.length || tabs.some((t) => t.groupId !== tabs[0].groupId || !selected.has(t.id))) return;
  const { title } = await chrome.tabGroups.get(tabs[0].groupId);
  const members = await chrome.tabs.query({ groupId: tabs[0].groupId });
  if (title && members.every((t) => ids.includes(t.id))) return;
  // The same goes for a group without a name: its tabs were together before.
  const from = new Set(tabs.map((t) => then?.tabs[t.id]?.group));
  const [only] = from;
  if (!title && from.size === 1 && then?.groups[only] && !then.groups[only].title && members.every((t) => ids.includes(t.id))) return;
  await learn(tabs.map((t) => t.id), then, over);
}

// over: tabs that went loose because these left their group; Undo brings them back too.
async function learn(ids, then, over = []) {
  const found = (await Promise.all(ids.map((id) => chrome.tabs.get(id).catch(() => null)))).filter((t) => t && t.groupId !== -1);
  if (!found.length) return;
  const tabs = found.filter((t) => t.groupId === found[0].groupId);
  const [{ title, color, id }] = onRecord([await chrome.tabGroups.get(tabs[0].groupId)], seen.pending);
  // Where they were before you moved them.
  const were = { tabs: {}, groups: {} };
  for (const id of [...tabs.map((t) => t.id), ...over]) {
    const was = then?.tabs[id];
    if (!was) continue;
    were.tabs[id] = was;
    if (then.groups[was.group]) were.groups[was.group] = then.groups[was.group];
  }
  if (!title) {
    const more = seen.unnamed[id];
    seen.unnamed[id] = { ids: [...new Set([...(more?.ids ?? []), ...tabs.map((t) => t.id)])], then: { tabs: { ...were.tabs, ...more?.then.tabs }, groups: { ...were.groups, ...more?.then.groups } } };
    return;
  }
  const keys = new Map(); // site -> one of its tabs
  for (const t of tabs) {
    const key = learnKey(t.url);
    if (key && !keys.has(key) && !isAt(title, placeFor(t))) keys.set(key, t);
  }
  if (!keys.size) return;
  await undoable(
    async (step) => {
      step.label = keys.size > 1 ? sayN("dragged_sites", keys.size, title) : say("dragged", keyName([...keys.keys()][0]), title);
      const learned = without(prefs.learned, keys);
      prefs.learned = learned;
      // Dragged back to where the built-in rules put it: forgetting is enough.
      for (const [key, t] of keys) if (!isAt(title, placeFor(t))) learned[key] = { title, color };
      await save({ learned });
    },
    (before) => {
      Object.assign(before.tabs, were.tabs);
      for (const g in were.groups) before.groups[g] ??= were.groups[g];
    },
  );
  learnedNow = true;
  await drawBadge();
  setTimeout(() => {
    learnedNow = false;
    drawBadge();
  }, 3000);
}
