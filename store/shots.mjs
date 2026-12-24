// Takes the store screenshots in store/images from the real extension in real, headed browsers. Linux only.
// Run: node store/shots.mjs [chrome|firefox|tiles ...], or with CHROMIUM set to Edge: node store/shots.mjs edge    Needs Xvfb, ffmpeg, openssl, certutil, and Playwright for the tiles.
// Every page shown is a made-up one served from this file. The certificate it makes is trusted only in throwaway profiles.
import { spawn, execFileSync as sh } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, rmSync } from "node:fs";
import { createServer } from "node:https";
import { connect, createServer as tcp } from "node:net";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname, OUT = join(ROOT, "store/images");
const EXT = process.env.EXT ?? ROOT, W = 1280, H = 800, DISPLAY = ":77";
const work = mkdtempSync(join(tmpdir(), "shots-")), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 15000) => { for (const end = Date.now() + ms; ; await sleep(120)) { let v; try { v = await f(); } catch {} if (v || Date.now() > end) return v; } };
const running = [];
const start = (cmd, args, env = {}) => { const p = spawn(cmd, args, { stdio: "ignore", env: { ...process.env, DISPLAY, LANG: "en_US.UTF-8", ...env } }); running.push(p); return p; };
mkdirSync(OUT, { recursive: true });

// --- Sample pages ---
const PAGES = {
  "canvas.northfield.example": ["Biology: Modules", "B", "#2e9e5b", "Week 6: Cells and energy", ["Read chapter 9 before Thursday.", "Lab groups are posted under People.", "Quiz 4 opens on Friday at noon."]],
  "library.northfield.example": ["Course reading list", "L", "#7a5bd0", "Course reading list", ["Six titles are on short loan this month."]],
  "mail.postbox.example": ["Inbox", "M", "#d6493f", "Inbox", ["Lab partners: who has the notes?", "Your library loan is due on Monday."]],
  "write.notes.example": ["Lab report draft", "N", "#2f7df0", "Lab report draft", ["Yeast makes more gas as the water gets warmer, up to a point. We tested five temperatures, three times each.", "Method: we mixed 5 g of yeast with 10 g of sugar in 100 ml of water, then measured the height of the foam every two minutes.", "Results: the foam rose fastest at 40 degrees. At 60 degrees it hardly rose at all.", "Next: add the chart, check the units and ask for comments before Friday."]],
  "plan.notes.example": ["Packing list", "N", "#2f7df0", "Packing list", ["Tent, torch, rain jacket."]],
  "bees.openreads.example": ["How bees find home", "O", "#e2812b", "How bees find home", ["Bees remember landmarks near the hive."]],
  "kitchen.example": ["Ten-minute tomato soup", "W", "#c23b6b", "Ten-minute tomato soup", ["A pan of soup for two, from things you probably have already.", "You need: one tin of tomatoes, half an onion, a clove of garlic, a spoon of butter and a slice of bread for each bowl.", "Soften the onion and garlic in the butter. Add the tomatoes and half a tin of water, then simmer for eight minutes.", "Blend it smooth, taste for salt and serve it hot with the toast."]],
  "bakery.example": ["Easy flatbread", "S", "#a8632a", "Easy flatbread", ["Flour, yogurt and a hot pan."]],
  "garden.example": ["Herbs on a windowsill", "G", "#3f8f3a", "Herbs on a windowsill", ["Basil likes the sunniest spot."]],
};
const SITES = { "northfield.example": ["School", "yellow"], "postbox.example": ["Mail & Calendar", "red"], "notes.example": ["Docs", "blue"], "openreads.example": ["Reading", "orange"] };
const LEARNED = JSON.stringify(Object.fromEntries(Object.entries(SITES).map(([k, [title, color]]) => [k, { title, color }])));
const LOOSE = ["kitchen.example", "bakery.example", "garden.example"], SORTED = Object.keys(PAGES).filter((h) => !LOOSE.includes(h));
const page = ([title, letter, color, head, lines]) => `<!doctype html><html lang="en"><meta charset="utf-8"><title>${title}</title>
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='${color}'/><text x='16' y='23' font-family='Inter,sans-serif' font-size='20' font-weight='700' fill='white' text-anchor='middle'>${letter}</text></svg>`)}">
<style>body{margin:0;background:#fff;color:#22303f;font:19px/1.6 Inter,sans-serif}main{max-width:640px;margin:72px 0 0 96px}h1{font-size:40px;line-height:1.15;letter-spacing:-.02em;margin:0 0 24px}p{margin:0 0 18px}</style><main><h1>${head}</h1>${lines.map((l) => `<p>${l}</p>`).join("")}</main></html>`;

let port;
async function serve() {
  // A throwaway authority and the pages' own certificate: Firefox won't take one that is both.
  const at = (f) => join(work, f), ca = at("ca");
  const cert = (key, out, name, ...more) => sh("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", at(key), "-out", at(out), "-days", "30", "-subj", "/CN=" + name, ...more], { stdio: "ignore" });
  cert("ca-key", "ca", "Sample authority");
  cert("key", "cert", "Sample pages", "-CA", ca, "-CAkey", at("ca-key"), "-addext", "basicConstraints=critical,CA:FALSE", "-addext", `subjectAltName=${Object.keys(PAGES).map((h) => "DNS:" + h).join()}`);
  const web = createServer({ key: readFileSync(at("key")), cert: readFileSync(at("cert")) }, (q, r) => { const p = PAGES[q.headers.host?.split(":")[0]]; r.writeHead(p ? 200 : 404, { "content-type": "text/html" }); r.end(p ? page(p) : ""); });
  await new Promise((r) => web.listen(0, "127.0.0.1", r)); port = web.address().port;
  return ca;
}
const trust = (db, ca) => { mkdirSync(db, { recursive: true }); sh("certutil", ["-d", "sql:" + db, "-N", "--empty-password"]); sh("certutil", ["-d", "sql:" + db, "-A", "-t", "CP,,", "-n", "sample", "-i", ca]); };
const shoot = async (name) => { await sleep(900); sh("ffmpeg", ["-loglevel", "error", "-y", "-f", "x11grab", "-draw_mouse", "0", "-video_size", `${W}x${H}`, "-i", DISPLAY, "-frames:v", "1", "-pix_fmt", "rgb24", join(OUT, name + ".png")]); console.log(name); };

const make = (hosts) => `(async()=>{for(const h of ${JSON.stringify(hosts)}){await chrome.tabs.create({url:'https://'+h+'/',active:false});await new Promise(r=>setTimeout(r,350))}
  while((await chrome.tabs.query({url:'https://*/*'})).filter(t=>t.status==='complete').length<(await chrome.tabs.query({})).filter(t=>(t.pendingUrl||t.url).startsWith('https')).length)await new Promise(r=>setTimeout(r,100));return 1})()`;
const front = (host) => `chrome.tabs.query({}).then(t=>chrome.tabs.update(t.find(t=>t.url.includes('${host}')).id,{active:true})).then(()=>1)`;
const ready = (n) => `chrome.tabs.query({}).then(t=>t.filter(t=>t.status==='complete'&&t.groupId!==-1).length>=${n})`;

// The same walk through the extension in both browsers. b.ev runs in the extension, b.setup in the setup page, b.popup in the open popup.
async function walk(b, n) {
  const { name, ev } = b;
  await b.setup(`document.querySelector('.profile')?1:0`); await shoot(name + n.setup);
  await b.setup(`(document.querySelector('.profile').click(),1)`); if (n.groups) await shoot(name + n.groups);
  await ev(`chrome.storage.local.set({learned:${LEARNED}}).then(()=>1)`);
  await ev(make(SORTED)); await b.setup(`($('go').click(),1)`); await sleep(1500);
  await ev(front("write.notes")); await b.closeSetup(); await until(() => ev(ready(6)));
  await ev(make(["kitchen.example"])); await sleep(2500); await shoot(name + n.strip);
  await ev(front("kitchen")); await sleep(500); await b.open(); await shoot(name + n.popup);
  await b.popup(`([...document.querySelectorAll('#chips .chip')].find(c=>c.textContent==='Reading').click(),1)`); await sleep(1500);
  if (n.undo) await shoot(name + n.undo);
  if (n.advanced) { await b.popup(`($('advanced').open=true,$('sort').scrollIntoView(),1)`); await shoot(name + n.advanced); await b.popup(`($('advanced').open=false,1)`); }
  await b.popup(`(document.querySelector('#undo button').click(),1)`); await sleep(1200); await b.close();
  await ev(make(LOOSE.slice(1))); await sleep(2500);
  await ev(`chrome.tabs.query({}).then(t=>{const at=${JSON.stringify(LOOSE)}.map(h=>t.find(t=>t.url.includes(h)).index);return chrome.tabs.highlight({tabs:at})}).then(()=>1)`);
  await sleep(500); await b.open(); await shoot(name + n.several);
}

async function chrome(ca, name = "chrome") {
  const home = join(work, "home"), at = 9477; trust(join(home, ".pki/nssdb"), ca);
  const p = start(process.env.CHROMIUM ?? "/usr/lib/chromium/chromium", ["--user-data-dir=" + join(work, name), "--remote-debugging-port=" + at, "--disable-features=DisableLoadExtensionCommandLineSwitch,DialMediaRouteProvider,GlobalMediaControls", "--load-extension=" + EXT, `--host-resolver-rules=MAP *.example 127.0.0.1:${port},MAP * 127.0.0.1:9`, "--no-first-run", "--no-default-browser-check", "--test-type", "--disable-infobars", "--disable-sync", "--no-proxy-server", "--force-light-mode", `--window-size=${W + 2},${H + 2}`, "--window-position=0,0", "about:blank"], { HOME: home, GOOGLE_API_KEY: "no", GOOGLE_DEFAULT_CLIENT_ID: "no", GOOGLE_DEFAULT_CLIENT_SECRET: "no" });
  const list = async () => (await fetch(`http://127.0.0.1:${at}/json`)).json();
  const to = async (end) => {
    const t = await until(async () => (await list()).find((t) => t.url.endsWith(end))); if (!t) throw Error("no " + end);
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, no) => { ws.onopen = r; ws.onerror = () => no(Error("closed")); }); let n = 0; const waits = {};
    ws.onmessage = (m) => { const d = JSON.parse(m.data); waits[d.id]?.(d); };
    return (e) => new Promise((r) => { const id = ++n; waits[id] = (d) => { if (d.error || d.result.exceptionDetails) console.log("ERR", e.slice(0, 90), JSON.stringify(d.error ?? d.result.exceptionDetails.exception?.description).slice(0, 300)); r(d.result?.result?.value); }; ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression: e, awaitPromise: true, returnByValue: true, userGesture: true } })); });
  };
  const ev = await to("/sort.js"), setup = await to("/welcome.html"); await until(() => setup(`document.querySelectorAll('.profile').length===12`));
  const id = await ev("chrome.runtime.id"); await fetch(`http://127.0.0.1:${at}/json/new?chrome://extensions`, { method: "PUT" });
  const x = await to("://extensions/"); await until(() => x(`!!chrome.developerPrivate`)); await x(`chrome.developerPrivate.updateExtensionConfiguration({extensionId:'${id}',pinnedToToolbar:true}).then(()=>1)`);
  await ev(`chrome.tabs.query({}).then(t=>chrome.tabs.remove(t.filter(t=>!t.url.includes('welcome')).map(t=>t.id))).then(()=>1)`); await sleep(800);
  let pop;
  await walk({ name: name + "-", ev, setup, closeSetup: () => ev(`chrome.tabs.query({}).then(t=>chrome.tabs.remove(t.find(t=>t.url.includes('welcome')).id)).then(()=>1)`),
    open: async () => { await ev("chrome.action.openPopup().then(()=>1)"); pop = await to("/popup.html"); await until(() => pop(`!$('app').hidden&&$('page').textContent!==''`)); }, popup: (e) => pop(e),
    close: async () => { await pop("(setTimeout(()=>window.close(),50),1)"); await sleep(500); } }, { setup: 3, strip: 1, popup: 2, undo: 4, several: 5 });
  p.kill();
}

async function firefox(ca) {
  const dir = join(work, "firefox"), U = "6f1d0c52-3b7e-4a94-9c1e-2d8a5b70e413", X = `moz-extension://${U}/`, at = 9478; trust(dir, ca);
  // Everything goes to the sample pages; other addresses get nothing.
  const proxy = tcp((s) => s.once("data", (d) => { const host = /^CONNECT ([^:]+):443/.exec(d)?.[1]; if (!PAGES[host]) return s.destroy(); const o = connect(port, "127.0.0.1", () => { s.write("HTTP/1.1 200 OK\r\n\r\n"); s.pipe(o).pipe(s); }); o.on("error", () => s.destroy()); }).on("error", () => {}));
  await new Promise((r) => proxy.listen(0, "127.0.0.1", r)); const via = proxy.address().port;
  const prefs = { "extensions.webextensions.uuids": JSON.stringify({ "tab-sorter@ericxu1070": U }), "network.proxy.type": 1, "network.proxy.http": "127.0.0.1", "network.proxy.http_port": via, "network.proxy.ssl": "127.0.0.1", "network.proxy.ssl_port": via, "browser.tabs.groups.enabled": true, "datareporting.policy.dataSubmissionEnabled": false, "browser.shell.checkDefaultBrowser": false, "app.update.enabled": false, "browser.aboutwelcome.enabled": false, "browser.startup.homepage_override.mstone": "ignore", "browser.toolbars.bookmarks.visibility": "never", "ui.systemUsesDarkTheme": 0, "layout.css.prefers-color-scheme.content-override": 1, "browser.theme.content-theme": 1, "extensions.activeThemeID": "firefox-compact-light@mozilla.org", "browser.tabs.warnOnClose": false, "browser.uitour.enabled": false, "identity.fxaccounts.enabled": false, "termsofuse.acceptedVersion": 999, "termsofuse.acceptedDate": String(Date.now()), "termsofuse.bypassNotification": true };
  writeFileSync(join(dir, "user.js"), Object.entries(prefs).map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join("\n"));
  const p = start(process.env.FIREFOX ?? "/usr/bin/firefox", ["--no-remote", "--profile", dir, "--width", W, "--height", H, "--remote-debugging-port", at, "--remote-allow-system-access", "about:blank"], { MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: "1", HOME: work });
  const ws = await until(() => new Promise((r) => { const w = new WebSocket(`ws://127.0.0.1:${at}/session`); w.onopen = () => r(w); w.onerror = () => r(); }), 30000);
  let n = 0; const wait = {}; ws.onmessage = (m) => { const d = JSON.parse(m.data); wait[d.id]?.(d); };
  const c = (method, params = {}) => new Promise((r) => { const id = ++n; wait[id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const run = async (e, context) => { const r = await c("script.evaluate", { expression: `(async()=>JSON.stringify(await (${e})))()`, target: { context }, awaitPromise: true, userActivation: true }); if (r.error || r.result.type === "exception") console.log("ERR", e.slice(0, 90), JSON.stringify(r).slice(0, 400)); return JSON.parse(r.result?.result?.value ?? "null"); };
  await c("session.new", { capabilities: {} });
  const top = (await c("browsingContext.getTree", { "moz:scope": "chrome" })).result.contexts.find((x) => x.url.endsWith("/browser.xhtml")).context, ui = (e) => run(e, top);
  const ins = await c("webExtension.install", { extensionData: { type: "path", path: EXT } }); if (ins.error) throw Error(ins.message);
  const w = await until(async () => (await c("browsingContext.getTree")).result.contexts.find((x) => x.url.endsWith("/welcome.html"))?.context); await sleep(1000);
  await ui(`(moveTo(0,0),resizeTo(${W + 2},${H + 2}),document.documentElement.removeAttribute('remotecontrol'),CustomizableUI.addWidgetToArea('tab-sorter_ericxu1070-browser-action','nav-bar'),document.querySelectorAll('notification-message').forEach(n=>n.remove()),1)`);
  await run(`chrome.tabs.query({}).then(t=>chrome.tabs.remove(t.filter(t=>!t.url.includes('welcome')).map(t=>t.id))).then(()=>1)`, w); await sleep(600);
  // The setup page keeps running the show from a hidden tab, and reaches the popup through the extension's own list of views.
  const ev = (e) => run(e, w);
  const popup = (e) => ev(`((v)=>((document,$,scrollTo)=>${e})(v.document,(id)=>v.document.getElementById(id),(x,y)=>v.scrollTo(x,y)))(chrome.extension.getViews({type:'popup'})[0])`);
  await walk({ name: "firefox-", ev, setup: ev, closeSetup: () => ui(`(gBrowser.hideTab(gBrowser.tabs.find(t=>t.linkedBrowser.currentURI.spec.endsWith('/welcome.html'))),1)`),
    open: async () => { await ui(`(window.focus(),1)`); await ev("chrome.action.openPopup().then(()=>1)"); await sleep(1500); }, popup, close: async () => { await ui(`(document.querySelector('.webextension-popup-browser')?.closest('panel').hidePopup(),1)`); await sleep(400); } }, { setup: 3, groups: 4, strip: 1, popup: 2, advanced: 5, several: 6 });
  p.kill();
}

// The promo tiles and the Edge logo are drawn, not photographed: the website's sky, sun and tab strip.
async function tiles() {
  const { chromium } = createRequire(import.meta.url)("playwright"), icon = readFileSync(join(ROOT, "icons/icon.svg"), "utf8");
  const GROUPS = [["School", "#fdd663", [["B", "#2e9e5b", "Biology"], ["Q", "#1d8fa5", "Quiz 4"]]], ["Travel", "#fcad70", [["F", "#5f6b7a", "Flights"], ["T", "#b58500", "Tram map"]]], ["Docs", "#8ab4f8", [["E", "#7a5bd0", "Essay"], ["P", "#c4601c", "Packing"]]], ["Mail & Calendar", "#f28b82", [["I", "#d6493f", "Inbox"], ["C", "#2e9e5b", "Week"]]]];
  const cloud = (x, y, w, o) => `<svg class="cloud" style="left:${x}px;top:${y}px;width:${w}px;opacity:${o}" viewBox="0 0 170 80"><path d="M24 80a24 24 0 0 1 0-48 21 21 0 0 1 16 4 34 34 0 0 1 64-10 25 25 0 0 1 33 14 20 20 0 0 1 9 40z" fill="#fff"/></svg>`;
  const tile = (w, h, k, groups, line, sky) => `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}body{width:${w}px;height:${h}px;overflow:hidden;background:#b5dbff;color:#10264a;font-family:Inter,system-ui,sans-serif;position:relative}
.sun{position:absolute;border-radius:50%;background:#fff3c4}.cloud{position:absolute}
.name{position:absolute;display:flex;align-items:center;font-weight:750;letter-spacing:-.035em;line-height:1}.name svg{flex:none}
.line{position:absolute;color:#2f4a70;letter-spacing:-.01em}
.strip{position:absolute;left:${16 * k}px;right:-${200 * k}px;bottom:${34 * k}px;height:${34 * k}px;display:flex;gap:${10 * k}px;align-items:stretch}
.panel{position:absolute;left:0;right:0;bottom:0;height:${34 * k}px;background:#fff}
.group{display:flex;align-items:center;gap:${4 * k}px;border-bottom:${2.5 * k}px solid var(--c)}
.chip{padding:${5 * k}px ${9 * k}px;border-radius:${7 * k}px;background:var(--c);color:#1b1e21;font-size:${13 * k}px;font-weight:650;white-space:nowrap}
.t{display:flex;align-items:center;gap:${6 * k}px;padding:0 ${9 * k}px;font-size:${12.5 * k}px;white-space:nowrap}
.t i{display:grid;place-items:center;width:${16 * k}px;height:${16 * k}px;border-radius:${4 * k}px;color:#fff;font:700 ${10 * k}px Inter,sans-serif}
.on{align-self:stretch;margin-bottom:-${2.5 * k}px;border-radius:${9 * k}px ${9 * k}px 0 0;background:#fff;font-weight:600}
</style>${sky}${line}<div class="panel"></div><div class="strip">${groups.map(([n, c, tabs], g) => `<div class="group" style="--c:${c}"><span class="chip">${n.replace("&", "&amp;")}</span>${tabs.map(([l, f, t], i) => `<span class="t${g === 0 && i === 0 ? " on" : ""}"><i style="background:${f}">${l}</i>${t}</span>`).join("")}</div>`).join("")}</div>`;
  const small = tile(440, 280, 1, GROUPS, `<div class="name" style="left:32px;top:62px;font-size:42px;gap:14px">${icon.replace("<svg", '<svg width="54" height="54"')}TabsForTabs</div><p class="line" style="left:33px;top:134px;font-size:19px">Tabs that sort themselves</p>`, `<div class="sun" style="width:210px;height:210px;right:-34px;bottom:-60px"></div>${cloud(322, 26, 84, 0.75)}`);
  const wide = tile(1400, 560, 2, GROUPS, `<div class="name" style="left:96px;top:128px;font-size:104px;gap:32px">${icon.replace("<svg", '<svg width="128" height="128"')}TabsForTabs</div><p class="line" style="left:100px;top:288px;font-size:40px">Tabs that sort themselves into groups</p>`, `<div class="sun" style="width:470px;height:470px;right:90px;bottom:-130px"></div>${cloud(900, 70, 210, 0.6)}${cloud(1190, 170, 140, 0.85)}`);
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM });
  for (const [name, w, h, html] of [["promo-440x280", 440, 280, small], ["promo-1400x560", 1400, 560, wide], ["logo-300x300", 300, 300, `<!doctype html><style>body{margin:0;display:grid;place-items:center;height:300px}</style>${icon.replace("<svg", '<svg width="240" height="240"')}`]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); await p.setContent(html); await p.waitForTimeout(150);
    const file = join(OUT, name + ".png"), raw = join(work, name + ".png"), clear = name.startsWith("logo");
    await p.screenshot({ path: raw, omitBackground: clear }); sh("ffmpeg", ["-loglevel", "error", "-y", "-i", raw, "-pix_fmt", clear ? "rgba" : "rgb24", file]); console.log(name);
  }
  await b.close();
}

const want = process.argv.slice(2), all = !want.length;
// Twice as big as the window, so the pointer, which starts in the middle, is not over it.
start("Xvfb", [DISPLAY, "-screen", "0", `${2 * W + 60}x${2 * H + 60}x24`, "-nolisten", "tcp"]); await sleep(800);
let code = 0;
try {
  const ca = await serve();
  if (all || want.includes("tiles")) await tiles();
  if (all || want.includes("chrome")) await chrome(ca);
  if (want.includes("edge")) await chrome(ca, "edge");
  if (all || want.includes("firefox")) await firefox(ca);
} catch (e) { console.log("FAILED", e.stack); code = 1; }
for (const p of running) p.kill(); await sleep(800); rmSync(work, { recursive: true, force: true }); process.exit(code);
