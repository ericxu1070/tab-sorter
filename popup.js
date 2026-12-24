const $ = (id) => document.getElementById(id);
const el = (tag, className = "", textContent = "") => Object.assign(document.createElement(tag), { className, textContent });
const paint = (node, color) => (node.style.setProperty("--c", `var(--${color})`), node);
const chip = (tag, title, color) => paint(Object.assign(el(tag, "chip", title), { title }), color);
let here; // the tab the popup is about
const isWhole = (tab) => (tab.splitViewId ?? -1) === (chrome.tabs.SPLIT_VIEW_ID_NONE ?? -1);
const listOf = new WeakMap(); // button -> the list it is in
let undone = ""; // what was just undone, said once in place of the Undo bar
const send = async (message) => {
  undone = "";
  // In a private window, say so: only this tab's own group may change. Send at once, as the popup may be closing.
  const said = await chrome.runtime.sendMessage(here?.incognito ? { ...message, private: true, group: here.groupId } : message);
  if (message.undo) undone = said; // the worker knows whether every tab could go back
  await render();
};

async function render() {
  const held = document.activeElement;
  await ready;
  // Either the feature is missing, or the browser has it and refused to group tabs in a normal window.
  const { noGroups, seen, pairs } = SUPPORTED ? await chrome.storage.session.get(["noGroups", "seen", "pairs"]) : {};
  const refused = !!noGroups;
  $("unsupported").hidden = SUPPORTED && !refused;
  $("app").hidden = !SUPPORTED || refused;
  $("retry").hidden = !SUPPORTED;
  if ($("app").hidden) return;
  const { id: windowId, incognito } = await chrome.windows.getCurrent();
  // Zen hides its empty tab from extensions, so there may be none.
  const [tab = { windowId, incognito, groupId: -1, title: "New tab" }] = await chrome.tabs.query({ active: true, currentWindow: true });
  here = tab;
  const everywhere = await chrome.tabGroups.query({});
  const all = onRecord(everywhere, seen?.pending);
  const open = all.filter((g) => g.windowId === tab.windowId);
  const current = open.find((g) => g.id === tab.groupId);
  const shown = everywhere.find((g) => g.id === tab.groupId)?.title;
  // Tabs you selected in the strip move together. Pinned and split view tabs stay where they are.
  const selected = await chrome.tabs.query({ highlighted: true, currentWindow: true });
  const many = selected.length > 1;
  const picked = (many ? selected : [tab]).filter((t) => !t.pinned && isWhole(t));
  const lead = [tab, ...picked].find((t) => picked.some((p) => p.id === t.id) && newGroupFor(t)) ?? tab; // names a new group
  const which = many ? [lead.id, ...picked.map((t) => t.id).filter((id) => id !== lead.id)] : tab.id;
  const these = picked.length === 1 ? "this tab" : `these ${picked.length} tabs`;
  $("page").textContent = many ? `${selected.length} tabs selected` : tab.title;
  $("dot").className = current ? "on" : "";
  if (current) paint($("dot"), current.color);

  const fresh = newGroupFor(lead);
  $("here").hidden = !fresh;
  $("nowhere").hidden = !!fresh;
  if (fresh) {
    const shared = many ? open.find((g) => picked.length && picked.every((t) => t.groupId === g.id)) : current; // the group they are all in
    const inIt = isAt(shared?.title, fresh);
    $("make").disabled = inIt || !picked.length;
    $("make").textContent = inIt ? `Already in ${shared.title}` : `Make ${fresh.title} a group${many && picked.length ? ` with ${these}` : ""}`;
    paint($("make"), colorFor(fresh.title));
    $("make").onclick = () => send({ assign: which });

    // Groups open in this window come first, then the rest.
    const colors = new Map(open.filter((g) => g.title).map((g) => [g.title, g.color]));
    for (const [title, color] of groupColors()) if (!colors.has(title) && !isOff(title)) colors.set(title, color);
    $("chips").replaceChildren(
      ...[...colors].map(([title, color]) => {
        const button = chip("button", title, color);
        button.disabled = !picked.length;
        if (title === shared?.title) button.ariaCurrent = "true";
        button.onclick = () => send({ assign: which, title });
        return button;
      }),
    );
    $("or").textContent = `${shared ? "Move" : "Or move"} ${many && picked.length ? these : "it"} to`;
    // These two are about the group of the tab you are looking at, so with more tabs selected they say which.
    $("manage").hidden = !current?.title;
    $("manage").className = many ? "many" : "";
    $("rename").textContent = many ? `Rename ${current?.title}` : "Rename";
    $("delete").textContent = many ? `Delete ${current?.title}, keep tabs` : "Delete, keep tabs";
    $("naming").hidden = true;
    $("taken").textContent = current && !same(shown, current.title) ? `Another group is already called ${shown}, so this one still counts as ${current.title}.` : "";
    const reach = new Set(all.filter((g) => !tab.incognito && same(g.title, current?.title)).map((g) => g.windowId));
    if (reach.size > 1) for (const w of await chrome.windows.getAll()) if (w.incognito) reach.delete(w.id); // private windows are left alone
    const elsewhere = reach.delete(chrome.windows.WINDOW_ID_NONE); // in an Opera workspace you aren't in
    const windows = reach.size;
    $("reach").textContent = elsewhere ? "Renames or deletes it in your other workspaces too." : windows > 1 ? `Renames or deletes it in ${windows} windows.` : "";
    $("reach").hidden = !$("reach").textContent;
    $("delete").onclick = () => send({ remove: current.title, forget: true });
    $("rename").onclick = () => {
      $("manage").hidden = true;
      $("naming").hidden = false;
      $("name").value = current.title;
      $("name").select();
    };
    $("naming").onsubmit = (event) => {
      event.preventDefault();
      const title = $("name").value.trim();
      if (!title || title === current.title) return render();
      if (!same(title, current.title) && [...colors.keys(), ...prefs.off].some((t) => same(t, title))) {
        $("taken").textContent = `You already have a group called ${title}.`;
        return;
      }
      send({ rename: current.title, title });
    };
    const key = learnKey(tab.url);
    $("hint").textContent = many ? hintFor(selected, picked) : tab.pinned ? "Unpin this tab to group it." : !isWhole(tab) ? "Tabs in split view can't be grouped." : tab.incognito ? "Private tabs aren't remembered." : key ? `New tabs from ${keyName(key)} will follow${prefs.paused ? " once setup is finished" : ""}.` : "This site covers too many topics, so only this tab moves.";
    if (pairs && picked.length === 1 && !tab.incognito) $("hint").textContent += " This browser only shows a group once it has two tabs.";
  }

  $("finish").hidden = !prefs.paused;
  $("sort").hidden = prefs.paused;
  await drawHistory();
  $("perSite").checked = prefs.perSite;
  const sites = Object.entries(prefs.learned).sort(([a], [b]) => a.localeCompare(b));
  $("learned").replaceChildren(
    ...sites.map(([key, { title, color }]) => {
      const row = el("li");
      const forget = Object.assign(el("button", "", "Forget"), { ariaLabel: `Forget ${keyName(key)}` });
      forget.onclick = () => send({ forget: key });
      row.append(Object.assign(el("span", "", keyName(key)), { title: keyName(key) }), chip("span", title, groupColors().get(title) ?? color), forget);
      return row;
    }),
  );
  if (!sites.length) $("learned").append(el("li", "hint", "None yet. Drag a tab into a group, or use the buttons above."));

  $("groups").replaceChildren(
    ...[...new Map([...prefs.off.map((title) => [title, colorFor(title)]), ...groupColors()])].map(([title, color]) => {
      const button = chip("button", title, color);
      const on = !isOff(title);
      button.ariaPressed = String(on);
      button.onclick = () => send(on ? { remove: title } : { on: title });
      return button;
    }),
  );
  // The lists are redrawn: keep the keyboard where it was, on the same button or the first one left in that list.
  if (held && !held.isConnected && listOf.has(held)) {
    const buttons = [...listOf.get(held).querySelectorAll("button:enabled")];
    (buttons.find((b) => b.textContent === held.textContent && b.ariaLabel === held.ariaLabel) ?? buttons[0] ?? document.querySelector("summary")).focus();
  }
  for (const list of [$("chips"), $("learned"), $("steps"), $("groups")]) for (const button of list.querySelectorAll("button")) listOf.set(button, list);
}

// What happens to several selected tabs, and to the ones among them that can't move.
function hintFor(selected, picked) {
  const keys = [...new Set(picked.map((t) => learnKey(t.url)).filter(Boolean))].map(keyName);
  const pinned = selected.filter((t) => t.pinned).length;
  const split = selected.length - picked.length - pinned;
  const stay = [pinned && `${pinned} pinned`, split && `${split} in split view`].filter(Boolean).join(" and ");
  const sites = keys.length > 2 ? `these ${keys.length} sites` : keys.join(" and ");
  const later = prefs.paused ? " once setup is finished" : "";
  const says = !picked.length ? "" : selected[0].incognito ? "Private tabs aren't remembered." : keys.length ? `New tabs from ${sites} will follow${later}.` : "These sites cover too many topics, so only these tabs move.";
  return [says, stay && `Not moving ${stay}.`].filter(Boolean).join(" ");
}

const ago = (at) => {
  const minutes = Math.floor((Date.now() - at) / 60000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes} min`;
  return minutes < 1440 ? `${Math.floor(minutes / 60)} h` : `${Math.floor(minutes / 1440)} d`;
};

async function drawHistory() {
  const { history: steps } = await chrome.storage.local.get({ history: [] });
  // The bar is for what you just did. After an hour it would only be in the way.
  const latest = steps[0] && Date.now() - steps[0].at < 3600000 ? steps[0] : undefined;
  $("undo").hidden = !latest && !undone;
  $("last").textContent = $("last").title = undone || [latest?.label, latest?.note].filter(Boolean).join(". ");
  $("undo").lastElementChild.hidden = !!undone;
  $("undo").lastElementChild.onclick = () => send({ undo: latest.id });
  $("recent").hidden = !steps.length;
  $("steps").replaceChildren(
    ...steps.map(({ id, label, at }) => {
      const row = el("li");
      const button = Object.assign(el("button", "", "Undo"), { ariaLabel: `Undo ${label}` });
      button.onclick = () => send({ undo: id });
      row.append(Object.assign(el("span", "", label), { title: label }), el("small", "", ago(at)), button);
      return row;
    }),
  );
}

$("finish").onclick = $("setup").onclick = () => chrome.tabs.create({ url: "welcome.html" });
$("perSite").onchange = ({ target }) => send({ perSite: target.checked });
$("sort").onclick = () => send({ sort: true });
$("reset").onclick = () => send({ reset: true });
$("import").onclick = () => chrome.tabs.create({ url: "import.html" }); // Firefox closes the popup when a file picker opens
$("export").onclick = () => {
  const url = URL.createObjectURL(new Blob([makeBackup()], { type: "application/json" }));
  Object.assign(el("a"), { href: url, download: "tab-sorter-settings.json" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};
$("feedback").onclick = () => openIssue("feedback");
$("request").onclick = () => openIssue("browser-support");
$("source").onclick = () => chrome.tabs.create({ url: REPO });
$("retry").onclick = async () => {
  await chrome.storage.session.remove("noGroups");
  await send({ sort: true });
};
// Session storage changes with every sorted tab; redrawing for that would wipe a name being typed.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "session" && !("noGroups" in changes)) return;
  if ($("naming").hidden) render();
});
render();
