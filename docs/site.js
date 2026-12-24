"use strict";
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const link = (text, href, props = {}) => el("a", { textContent: text, href, ...props });
const REPO = $("repo").href;
for (const a of document.querySelectorAll("[data-repo]")) a.href = REPO + a.dataset.repo;

// The video's own words run along its bottom edge, so its controls sit under it, in full screen too. The browser's own stay
// for people without JavaScript, with room made for them in site.css.
{
  const film = $("film"), seek = $("film-seek"), player = $("player");
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const toggle = () => (film.paused ? film.play().catch(() => {}) : film.pause());
  const show = () => {
    const total = film.duration || Number(seek.max);
    seek.max = total;
    seek.value = film.currentTime;
    seek.style.setProperty("--done", `${(film.currentTime / total) * 100}%`);
    $("film-time").textContent = `${clock(film.currentTime)} / ${clock(total)}`;
    seek.setAttribute("aria-valuetext", $("film-time").textContent);
    $("film-play").textContent = film.paused ? "Play" : "Pause";
  };
  for (const type of ["play", "pause", "timeupdate", "seeking", "durationchange", "ended"]) film.addEventListener(type, show);
  film.addEventListener("play", () => $("stage").classList.remove("fresh"));
  film.addEventListener("click", toggle);
  $("film-play").onclick = toggle;
  $("film-mute").onclick = () => { film.muted = !film.muted; };
  film.addEventListener("volumechange", () => { $("film-mute").textContent = film.muted ? "Unmute" : "Mute"; });

  // Full screen takes the whole player, controls included. An iPhone can only do it with the bare video, in its own player.
  const inFull = () => (document.fullscreenElement ?? document.webkitFullscreenElement) === player;
  const enter = player.requestFullscreen ?? player.webkitRequestFullscreen;
  const leave = document.exitFullscreen ?? document.webkitExitFullscreen;
  for (const type of ["fullscreenchange", "webkitfullscreenchange"]) document.addEventListener(type, () => {
    player.classList.toggle("full", inFull());
    $("film-full").textContent = inFull() ? "Exit" : "Full screen";
  });
  $("film-full").onclick = () => (inFull() ? leave.call(document) : enter ? enter.call(player) : film.webkitEnterFullscreen?.())?.catch?.(() => {});
  $("film-full").hidden = !enter && !film.webkitEnterFullscreen;
  seek.oninput = () => { film.currentTime = Number(seek.value); show(); };
  film.controls = false;
  $("stage").classList.add("fresh");
  $("film-bar").hidden = false;
}

// --- The demo strip: the page's own markup is the sorted state; "messy" throws the tabs in a pile. ---
{
  const demo = $("demo");
  const slots = [...document.querySelectorAll(".slot")];
  const chips = [...document.querySelectorAll("#strip .chip")];
  // Where each tab lies in the pile: across, down (0 to 1), and tilt.
  const PILE = [[.2, .9, -7], [.62, .16, 11], [.44, .7, 5], [.8, .86, 8], [.3, .45, -13], [.55, .93, -3], [.72, .6, -9], [.5, .36, -5], [.24, .7, 14], [.78, .36, 16], [.4, .12, -17]];
  let used = false;

  function place() {
    const pile = document.querySelector(".pile").getBoundingClientRect();
    slots.forEach((slot, i) => {
      const [across, down, tilt] = PILE[i];
      const at = slot.getBoundingClientRect();
      const tab = slot.firstElementChild;
      tab.style.setProperty("--i", i);
      tab.style.setProperty("--x", `${pile.left + across * (pile.width - 150) - at.left}px`);
      tab.style.setProperty("--y", `${pile.top + 60 + down * (pile.height - 74) - at.top}px`);
      tab.style.setProperty("--r", `${tilt}deg`);
    });
  }
  function pose(messy) {
    if (messy) {
      for (const chip of chips) fold(chip, false);
      place();
    }
    demo.classList.toggle("messy", messy);
    for (const chip of chips) chip.disabled = messy;
    $("report").replaceChildren(
      messy ? "11 tabs, no groups." : "11 tabs, 4 groups. All sorted.",
      el("span", { textContent: messy ? "We've all been there." : "This strip is a demo. Click a group name to fold it." }),
    );
    $("replay").textContent = messy ? "Sort my tabs" : "Undo";
    $("replay").className = messy ? "make" : "plain";
  }
  function fold(chip, closed) {
    chip.parentElement.classList.toggle("closed", closed);
    chip.setAttribute("aria-expanded", String(!closed));
  }
  for (const chip of chips) chip.onclick = () => fold(chip, !chip.parentElement.classList.contains("closed"));
  $("replay").hidden = false;
  $("replay").onclick = () => {
    used = true;
    $("report").setAttribute("role", "status"); // announce changes the visitor asked for, not the opening one
    pose(!demo.classList.contains("messy"));
  };
  addEventListener("resize", () => demo.classList.contains("messy") && place());
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    demo.classList.add("still");
    pose(true);
    demo.offsetWidth; // apply the pile before transitions come back
    demo.classList.remove("still");
    setTimeout(() => used || pose(false), 1600);
  }
}

// --- Browsers. What works comes only from browsers.json, never from the engine. ---
const STATUS = {
  supported: { label: "Supported", color: "green", about: "We tested it, or the browser's own documentation says it works." },
  expected: { label: "Expected but not tested", color: "yellow", about: "The pieces seem to be there, but we haven't tried it." },
  partial: { label: "May not work properly", color: "orange", about: "People report problems, or it needs a workaround." },
  unsupported: { label: "Not supported", color: "grey", about: "It can't run here today." },
};
const ZIP = { chromium: "downloads/tab-sorter-chromium.zip", firefox: "downloads/tab-sorter-firefox.zip" };
const text = (value) => (typeof value === "string" ? value.trim() : "");

// Keep only entries we can show honestly. Anything missing or odd counts against, not for.
function clean(data) {
  return (Array.isArray(data?.browsers) ? data.browsers : []).filter((b) => text(b?.id) && text(b.name)).map((b) => ({
    id: b.id, name: b.name, note: text(b.note), version: text(b.minVersion) || (Number.isFinite(b.minVersion) ? String(b.minVersion) : ""),
    status: STATUS[b.status] ? b.status : "unsupported", tested: b.evidence === "tested", advise: b.advise !== false, engine: text(b.engine),
    zip: ZIP[b.package] || "", store: /^https:\/\//.test(text(b.storeUrl)) ? b.storeUrl : "", storeName: text(b.storeName), address: text(b.extensionsPage),
  }));
}
function older(version, wanted) {
  const [a, b] = [version, wanted].map((v) => (v.match(/\d+/g) || []).map(Number));
  if (!a.length || !b.length) return false;
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
}

let browsers = [];
let me = { id: "", name: "", version: "", engine: "", os: "", mobile: false, sure: true };
const flat = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/^(google|microsoft|mozilla)/, "");
const entryFor = ({ id, name }) => browsers.find((b) => b.id === id) || browsers.find((b) => name && flat(b.name) === flat(name));

const askFor = (text) => link(text, "#request", { onclick: () => fillAsk(shown()) });
const toPicker = (e) => { e.preventDefault(); $("install").scrollIntoView(); $("browser").focus({ preventScroll: true }); };
const pickAnother = (text) => link(text, "#install", { onclick: toPicker });
let picked = null; // null = whatever was detected
const shown = () => picked === null ? { ...me, entry: me.mobile ? undefined : entryFor(me) } : { id: picked, name: browsers.find((b) => b.id === picked)?.name || "", entry: browsers.find((b) => b.id === picked), version: picked === entryFor(me)?.id ? me.version : "" };

// Everything the page says about one browser.
function verdict(now) {
  const { entry, name, version } = now;
  if (picked === null && me.mobile) return { kind: "mobile" };
  if (!name) return { kind: "unknown" };
  if (!entry) return { kind: "unlisted" };
  if (entry.status === "partial" || entry.status === "unsupported" || !(entry.zip || entry.store)) return { kind: "no" };
  if (!entry.advise) return { kind: "against" };
  if (older(version, entry.version)) return { kind: "old" };
  return { kind: entry.store ? "store" : "zip" };
}

const NO_STORE = $("install-about").textContent;
function draw() {
  const now = shown();
  const { entry } = now;
  const name = entry?.name || now.name;
  const { kind } = verdict(now);
  const get = $("get");
  get.removeAttribute("download");
  get.onclick = null;
  const button = (label, href) => { get.textContent = label; get.href = href; };
  const say = (...parts) => $("about-get").replaceChildren(...parts);
  const also = (...links) => $("alt").replaceChildren(...links);
  const standing = entry && entry.status === "expected" ? `Expected but not tested. ${entry.note}` : entry?.note || "";

  if (kind === "mobile") {
    button("Copy the link for your computer", "./");
    get.onclick = (e) => { e.preventDefault(); copy(location.href.split("#")[0], get, "Link copied"); };
    say("TabsForTabs runs in desktop browsers. Phone and tablet browsers don't let extensions group tabs.");
    also(link("See which browsers work", "#browsers"));
  } else if (kind === "unknown") {
    button("Pick your browser", "#install");
    get.onclick = toPicker;
    say("We can't tell which browser this is.");
    also(askFor("Request support for this browser"));
  } else if (kind === "unlisted") {
    button(`Request support for ${name}`, "#request");
    get.onclick = () => fillAsk(now);
    say(`${name} isn't on our list, so we don't know if TabsForTabs works in it.`);
    also(pickAnother("Pick a different browser"));
  } else if (kind === "no") {
    button(`Request support for ${name}`, "#request");
    get.onclick = () => fillAsk(now);
    say(`${STATUS[entry.status].label}. ${entry.note}`);
    also(...(entry.zip && entry.status === "partial" ? [link("Try it anyway", "#install")] : []), pickAnother("Pick a different browser"));
  } else if (kind === "against") {
    button("Pick a different browser", "#install");
    get.onclick = toPicker;
    say(`We don't recommend it in ${name}. ${entry.note}`);
    also(link("See which browsers work", "#browsers"));
  } else if (kind === "old") {
    button(`Update ${name} first`, "#install");
    say(`TabsForTabs needs ${name} ${entry.version} or newer. You have ${now.version}.`);
    also(pickAnother("Pick a different browser"));
  } else {
    button(kind === "store" ? `Add to ${name}` : `Download for ${name}`, entry.store || entry.zip);
    if (kind === "zip") {
      get.download = "";
      // The download starts by itself; the steps are what they need next.
      get.onclick = () => setTimeout(() => { $("install").scrollIntoView(); $("install-title").focus({ preventScroll: true }); }, 300);
    }
    const twin = picked === null && !me.sure;
    if (twin && me.engine === "chromium") say("You're on Chrome or a Chrome-based browser. Some of those look exactly like Chrome to this page, and not all of them work. If yours isn't Chrome, pick it.");
    else if (entry.zip === ZIP.firefox && kind === "zip") say(`${standing}${twin ? " If yours is based on Firefox but isn't Firefox, pick it below." : ""} For now Firefox removes it when you close Firefox, because it isn't signed yet.`.trim());
    else say(standing);
    also(pickAnother(twin && me.engine === "chromium" ? "Pick your browser" : `Not using ${name}?`), ...(kind === "zip" ? [link("How to install it", "#install")] : []));
  }

  $("window-title").textContent = name ? (kind === "zip" || kind === "store" ? `Install in ${name}` : kind === "mobile" ? "On your computer" : name) : "Pick your browser";
  $("browser").value = picked ?? entry?.id ?? "";
  $("steps").replaceChildren(...steps(kind, entry, name, now));
  $("install-about").textContent = kind === "store" ? "Your browser adds it from its store and keeps it up to date."
    : browsers.some((b) => b.store) ? "Some browsers can add it from their store. In the others, you add the downloaded file yourself." : NO_STORE;
  const mark = entry && STATUS[entry.status];
  $("standing").replaceChildren(...(mark ? [chip(mark), el("p", { textContent: [entry.note, proof(entry)].filter(Boolean).join(" ") })] : []));
}

const chip = ({ label, color }) => {
  const node = el("span", { className: "chip", textContent: label });
  node.style.setProperty("--c", `var(--${color})`);
  return node;
};
const proof = ({ status, tested, note }) => (status !== "supported" || /\btested\b/i.test(note) ? "" : tested ? "We tested it." : "That's from its documentation. We haven't tested it ourselves.");

function steps(kind, entry, name, now) {
  const p = (textContent) => el("p", { textContent });
  const gap = (node) => { node.style.marginTop = "18px"; return node; };
  if (kind === "mobile") return [el("h3", { textContent: "Open this page on your computer" }), p("You can also pick the browser you use there to see its steps now.")];
  if (kind === "unknown") return [el("h3", { textContent: "Which browser do you use?" }), p("Pick it from the menu to see if it works and how to install it."), gap(askFor("Mine isn't listed"))];
  if (kind === "unlisted") return [el("h3", { textContent: `We haven't looked at ${name} yet` }), p("Ask for it and we'll know someone wants it."), gap(el("p", {}, askFor(`Request support for ${name}`)))];
  if (kind === "against") return [el("h3", { textContent: `Not recommended in ${name}` }), p(entry.note)];
  if (kind === "old") return [el("h3", { textContent: `Update ${name}, then come back` }), p(`TabsForTabs needs version ${entry.version} or newer. You have ${now.version}. In most browsers, opening the About page from the menu starts the update.`)];
  if (kind === "store") return [el("h3", { textContent: "Add it from the store" }), el("p", {}, link(`Get it from ${entry.storeName || "the store"}`, entry.store, { className: "make" })), gap(p("A setup page opens when it's done. Pick what your tabs are for."))];
  if (kind === "no" && !(entry.status === "partial" && entry.zip)) return [el("h3", { textContent: `Not in ${name} for now` }), p(entry.note || "It can't run here today."), gap(el("p", {}, askFor(`Request support for ${name}`)))];

  const row = (...parts) => el("li", {}, ...parts);
  const small = (textContent) => el("small", { textContent });
  const get = link("Download the zip", entry.zip, { download: "" });
  const setup = row("A setup page opens. Pick what your tabs are for.");
  const list = entry.zip === ZIP.firefox
    ? [
        row(get, ". Leave it zipped."),
        row(`Copy this address and paste it into ${name}'s address bar.`, address(/^about:debugging/.test(entry.address) ? entry.address : "about:debugging#/runtime/this-firefox")),
        row("Click Load Temporary Add-on and choose the zip.", small("Firefox removes it when you close Firefox. That's its rule for add-ons that aren't signed, and this one isn't signed yet.")),
        setup,
      ]
    : [
        row(get, " and unzip it into a folder you'll keep.", small("The browser runs it from that folder, so don't delete it.")),
        entry.address ? row(`Copy this address and paste it into ${name}'s address bar.`, address(entry.address), small("Web pages aren't allowed to open it for you.")) : row(`Open the extensions page from ${name}'s menu.`),
        row("Turn on Developer mode."),
        row("Click Load unpacked and choose the unzipped folder.", small("It's the one with manifest.json inside. It won't update by itself when added this way.")),
        setup,
      ];
  const head = entry.status === "partial" ? [el("h3", { textContent: "You can try it, but expect problems" })] : [];
  return [...head, el("ol", {}, ...list)];
}

function address(value) {
  const button = el("button", { type: "button", textContent: "Copy", onclick: () => copy(value, button, "Copied") });
  button.setAttribute("aria-label", `Copy ${value}`);
  return el("div", { className: "copy" }, el("code", { textContent: value }), button);
}
async function copy(value, button, done) {
  const before = button.dataset.label ?? (button.dataset.label = button.textContent);
  try {
    await navigator.clipboard.writeText(value);
    button.textContent = done;
    button.setAttribute("aria-live", "polite");
  } catch {
    const code = button.parentElement.querySelector("code"); // can't copy: select it so they can
    if (code) getSelection().selectAllChildren(code);
    button.textContent = code ? "Press copy on your keyboard" : "Copy it from the address bar";
  }
  setTimeout(() => (button.textContent = before), 2500);
}

function list() {
  $("list").replaceChildren(...Object.entries(STATUS).flatMap(([status, about]) => {
    const some = browsers.filter((b) => b.status === status);
    if (!some.length) return [];
    const rows = some.map((b) => {
      const works = (status === "supported" || status === "expected") && (b.zip || b.store);
      const button = el("button", {
        type: "button", textContent: works ? "Install" : "Request support",
        onclick: () => {
          if (works) choose(b.id);
          else fillAsk({ name: b.name, version: entryFor(me)?.id === b.id ? me.version : "" });
          $(works ? "install" : "request").scrollIntoView();
          $(works ? "install-title" : "request-title").focus({ preventScroll: true });
        },
      });
      button.setAttribute("aria-label", works ? `Install in ${b.name}` : `Request support for ${b.name}`);
      const detail = el("div", {}, b.note || about.about, el("small", { textContent: [proof(b), works && b.version && `Needs version ${b.version} or newer.`].filter(Boolean).join(" ") }));
      return el("li", {}, el("b", { textContent: b.name }), detail, ...(b.advise ? [button] : []));
    });
    const head = [el("h3", { className: "chip", textContent: about.label }), el("p", { textContent: about.about })];
    // The long "no" list starts folded, but always says who's in it.
    const set = status === "unsupported"
      ? el("details", { className: "set", open: entryFor(me)?.status === status && !me.mobile }, el("summary", {}, head[0], el("p", { textContent: ` ${some.map((b) => b.name).join(", ")}` })), el("ul", {}, ...rows))
      : el("div", { className: "set" }, ...head, el("ul", {}, ...rows));
    set.style.setProperty("--c", `var(--${about.color})`);
    return [set];
  }));
}

function choose(id) {
  picked = id;
  draw();
}

// --- Asking for support: the visitor sees and can edit all of it before GitHub opens. ---
const form = $("ask");
const field = (name) => form.elements.namedItem(name);
function askLink() {
  const query = ["browser", "os", "details"].filter((n) => field(n).value.trim()).map((n) => `&${n}=${encodeURIComponent(field(n).value.trim())}`);
  $("ask-go").href = `${REPO}/issues/new?template=browser-support.yml${query.join("")}`;
}
function fillAsk({ name = "", version = "" }) {
  field("browser").value = `${name} ${name && version}`.trim();
  field("os").value = me.os;
  askLink();
}
form.oninput = askLink;
form.onsubmit = (e) => { e.preventDefault(); $("ask-go").click(); };

$("browser").onchange = ({ target }) => {
  if (target.value !== "other") return choose(target.value);
  choose("");
  fillAsk({});
  $("request").scrollIntoView();
  field("browser").focus({ preventScroll: true });
};

const checked = () => {
  document.documentElement.classList.remove("checking");
  document.documentElement.dataset.ready = "";
};
(async () => {
  document.documentElement.classList.add("checking");
  setTimeout(checked, 3000); // a slow list never hides the downloads for long
  me = await readBrowser();
  fillAsk(me);
  try {
    const reply = await fetch("browsers.json");
    browsers = clean(await reply.json());
  } catch { /* handled below */ }
  if (!browsers.length) {
    // Without the list we make no claims. The plain download links in the page stay as they are.
    $("list").replaceChildren(el("p", { className: "lede", textContent: "The browser list didn't load. Reload the page to try again." }));
    checked();
    return;
  }
  $("browser").append(el("option", { value: "", textContent: "Choose one", disabled: true }), ...browsers.map((b) => el("option", { value: b.id, textContent: b.name })), el("option", { value: "other", textContent: "Not listed" }));
  $("pick").hidden = false;
  list();
  draw();
  checked();
  // Arc adds its variables a moment after the page loads.
  if (me.id === "chrome") setTimeout(async () => {
    const again = await readBrowser();
    if (again.id === me.id || picked !== null) return;
    me = again;
    fillAsk(me);
    draw();
  }, 700);
})();
