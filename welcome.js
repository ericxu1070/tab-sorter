const $ = (id) => document.getElementById(id);
const el = (tag, className = "", textContent = "") => Object.assign(document.createElement(tag), { className, textContent });
const COLOR = new Map(RULES.map(([title, color]) => [title, color]));
// Built-in groups are known by their English title and shown under the name they go by here.
const builtIn = (tag, id) => chip(tag, nameOf(id), COLOR.get(id));
const chip = (tag, title, color) => {
  const node = el(tag, "chip", title);
  node.style.setProperty("--c", `var(--${color})`);
  return node;
};
let offered = []; // groups listed on step 2, in order
let chosen = new Set();

function show(step) {
  for (const id of ["who", "groups", "done"]) {
    $(id).hidden = id !== step;
    $(`to-${id}`).toggleAttribute("aria-current", id === step);
    if (id === step) $(`to-${id}`).ariaCurrent = "step";
  }
  document.querySelector(`#${step} h1`).focus();
  scrollTo(0, 0);
}

function pick(name, groups) {
  offered = [...groups];
  chosen = new Set(groups);
  $("groups-title").textContent = name;
  $("to-groups").disabled = false;
  drawGroups();
  show("groups");
}

function drawGroups() {
  $("picked").replaceChildren(
    ...offered.map((title) => {
      const label = el("label");
      const box = Object.assign(el("input"), { type: "checkbox", checked: chosen.has(title) });
      box.onchange = () => {
        chosen[box.checked ? "add" : "delete"](title);
        drawButton();
      };
      const name = el("span", "name");
      name.append(builtIn("span", title));
      label.append(name, el("span", "about", ABOUT[title] ?? ""), box);
      const row = el("li");
      row.append(label);
      return row;
    }),
  );
  const rest = Object.keys(ABOUT).filter((title) => !offered.includes(title));
  $("more-title").hidden = !rest.length;
  $("more").replaceChildren(
    ...rest.map((title) => {
      const button = builtIn("button", title);
      button.title = ABOUT[title];
      button.onclick = () => {
        offered.push(title);
        chosen.add(title);
        drawGroups();
        $("picked").lastElementChild.querySelector("input").focus();
      };
      return button;
    }),
  );
  drawButton();
}

function drawButton() {
  $("go").disabled = !chosen.size;
  $("go").textContent = say(chosen.size ? "sort_mine" : "pick_one");
}

async function finish(groups) {
  await chrome.runtime.sendMessage({ setup: groups });
  if ((await chrome.storage.session.get("noGroups")).noGroups) return explain();
  const open = (await chrome.tabGroups.query({})).filter((g) => g.title);
  const tabs = (await chrome.tabs.query({})).filter((t) => open.some((g) => g.id === t.groupId));
  const names = new Map(open.map((g) => [g.title, g.color]));
  $("done-title").textContent = tabs.length
    ? say("all_sorted", sayN("count_tabs", tabs.length), sayN("count_groups", names.size))
    : say("all_set");
  $("result").replaceChildren(...[...names].map(([title, color]) => chip("span", title, color)));
  $("to-done").disabled = false;
  show("done");
}

function explain() {
  document.querySelector("nav").style.visibility = "hidden";
  for (const id of ["who", "groups", "done"]) $(id).hidden = true;
  $("unsupported").hidden = false;
}

for (const id of ["who", "groups", "done"]) $(`to-${id}`).onclick = () => show(id);
$("back").onclick = () => show("who");
$("go").onclick = async () => {
  $("go").disabled = true;
  await finish(offered.filter((title) => chosen.has(title)));
  $("go").disabled = false;
};
$("feedback").onclick = () => openIssue("feedback");
$("request").onclick = () => openIssue("browser-support");
$("source").onclick = () => chrome.tabs.create({ url: REPO });
$("close").onclick = async () => chrome.tabs.remove((await chrome.tabs.getCurrent()).id);

ready.then(() => {
  if (!SUPPORTED) return explain();
  $("profiles").append(
    ...PROFILES.map(({ id, groups }) => {
      const name = say(`profile_${id}`);
      const card = el("button", "profile");
      const chips = el("span", "chips");
      chips.append(...groups.map((title) => builtIn("span", title)));
      card.append(el("b", "", name), el("span", "", say(`profile_${id}_about`)), chips);
      card.onclick = () => pick(name, groups);
      return card;
    }),
  );
  // Someone who used it before profiles existed can always go back to those groups.
  const personal = fallback !== EVERYDAY && (prefs.groups === null || prefs.hadPersonal);
  $("keep").textContent = say(personal ? "keep_mine" : "skip");
  $("keep").onclick = () => finish(personal ? null : EVERYDAY);
  show("who");
});
