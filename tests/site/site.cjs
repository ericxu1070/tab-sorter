// Checks the website in docs/ for each kind of visitor. tests/run.sh doesn't run this one.
// Run: node tests/site/site.cjs [docs folder]
// Needs python3 and Playwright with its Chromium: npm install -g playwright && npx playwright install chromium
// If Playwright lives somewhere else, set NODE_PATH to that node_modules folder. CHROMIUM picks another browser binary.
const fs = require("fs"), path = require("path"), { spawn, execSync } = require("child_process");
const { chromium } = (() => {
  try { return require("playwright"); } catch { /* try the global one */ }
  try { return require(path.join(execSync("npm root -g", { encoding: "utf8" }).trim(), "playwright")); } catch {
    console.error("Playwright isn't installed. See the top of this file.");
    process.exit(2);
  }
})();
const docs = path.resolve(process.argv[2] || path.join(__dirname, "../../docs"));
const PORT = 9710, URL_ = `http://localhost:${PORT}/tab-sorter/`;
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, "fixture.json")));
let bad = 0;
const ok = (name, pass, got = "") => { if (!pass) bad++; console.log(`${pass ? "PASS" : "FAIL"} ${name}${pass ? "" : ` -> ${JSON.stringify(got).slice(0, 900)}`}`); };
const G = { brand: "Not/A)Brand", version: "8" };
const cr = (v, extra = "") => `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${v}.0.0.0 Safari/537.36${extra}`;
const brands = (name, v, c = v) => [G, { brand: "Chromium", version: String(c) }, { brand: name, version: String(v) }];
const and = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)";
const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const ff = (v) => `Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:${v}.0) Gecko/20100101 Firefox/${v}.0`;
const zipC = /downloads\/tab-sorter-chromium\.zip$/, amo = /^https:\/\/addons\.mozilla\.org\/firefox\/addon\/tabsfortabs\/$/, ask = /#request$/;
// name, visitor, button label, button link, text under the button, install steps
const CASES = [
  ["Chrome", { ua: cr(150), brands: brands("Google Chrome", 150) }, "Download for Chrome", zipC, /Chrome or a Chrome-based browser/, /chrome:\/\/extensions.*Load unpacked/s],
  ["Chrome without client hints", { ua: cr(150) }, "Download for Chrome", zipC, /Chrome or a Chrome-based browser/, /chrome:\/\/extensions/],
  ["Old Chrome", { ua: cr(100), brands: brands("Google Chrome", 100) }, "Update Chrome first", /#install$/, /120 or newer\. You have 100/, /Update Chrome/],
  ["Edge", { ua: cr(150, " Edg/150.0.0.0"), brands: brands("Microsoft Edge", 150) }, "Download for Microsoft Edge", zipC, /documents/, /edge:\/\/extensions/],
  ["Opera, partial", { ua: cr(150, " OPR/134.0.0.0"), brands: brands("Opera", 134, 150) }, "Request support for Opera", ask, /^May not work properly\. .*refuses/, /You can try it, but expect problems.*opera:\/\/extensions/s],
  ["Opera by UA only", { ua: cr(150, " OPR/134.0.0.0") }, "Request support for Opera", ask, /not work properly/, /expect problems/],
  ["Opera GX, expected", { ua: cr(150, " OPR/134.0.0.0"), brands: brands("Opera GX", 134, 150) }, "Download for Opera GX", zipC, /^Expected but not tested\./, /opera:\/\/extensions/],
  ["Opera GX by UA only", { ua: cr(150, " OPX/134.0.0.0") }, "Download for Opera GX", zipC, /^Expected but not tested\./, /opera:\/\/extensions/, "Opera GX 134"],
  ["Opera Air, unlisted", { ua: cr(150, " OPR/134.0.0.0"), brands: brands("Opera Air", 134, 150) }, "Request support for Opera Air", ask, /isn't on our list/, /haven't looked/],
  ["Brave by brand", { ua: cr(150), brands: brands("Brave", 150) }, "Download for Brave", zipC, /^Expected but not tested\./, /brave:\/\/extensions/],
  ["Brave by quirk", { ua: cr(150), brave: true }, "Download for Brave", zipC, /^Expected but not tested\./, /brave:\/\/extensions/],
  ["Vivaldi, says so", { ua: cr(150, " Vivaldi/7.9") }, "Request support for Vivaldi", ask, /^Not supported\. /, /Not in Vivaldi/],
  ["Vivaldi posing as Chrome", { ua: cr(150), brands: brands("Google Chrome", 150) }, "Download for Chrome", zipC, /not all of them work/, /Load unpacked/],
  ["Arc", { ua: cr(150), brands: brands("Google Chrome", 150), arc: true }, "Request support for Arc", ask, /^Not supported\. /, /Not in Arc/],
  ["Unknown Chromium", { ua: cr(150), brands: brands("Comet", 150) }, "Request support for Comet", ask, /isn't on our list/, /haven't looked/],
  ["Plain Chromium, unlisted", { ua: cr(150), brands: [G, { brand: "Chromium", version: "150" }] }, "Request support for Chromium", ask, /isn't on our list/, /haven't looked/],
  ["Firefox", { ua: ff(150) }, "Add to Firefox", amo, /^/, /Get it from/],
  ["Old Firefox", { ua: ff(128) }, "Update Firefox first", /#install$/, /139 or newer\. You have 128/, /Update Firefox/],
  ["Safari", { ua: `${mac} Version/19.0 Safari/605.1.15` }, "Request support for Safari", ask, /^Not supported\. /, /Not in Safari/],
  ["Samsung Internet", { ua: `${and} SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36` }, "Copy the link for your computer", /tab-sorter\/$/, /desktop browsers/, /on your computer/],
  ["Android Chrome", { ua: `${and} Chrome/150.0.0.0 Mobile Safari/537.36`, brands: brands("Google Chrome", 150), platform: "Android", mobile: true }, "Copy the link for your computer", /tab-sorter\/$/, /desktop browsers/, /on your computer/],
  ["iPhone", { ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1" }, "Copy the link for your computer", /tab-sorter\/$/, /desktop browsers/, /on your computer/],
  ["iPad posing as a Mac", { ua: `${mac} Version/19.0 Safari/605.1.15`, touch: 5 }, "Copy the link for your computer", /tab-sorter\/$/, /desktop browsers/, /on your computer/],
  ["Garbage", { ua: "\u2603 <b>x</b> ((( 9/9" }, "Pick your browser", /#install$/, /can't tell/, /Which browser/],
];
function spoof({ ua, brands, platform, mobile = false, touch = 0, brave, arc }) {
  const set = (k, v) => Object.defineProperty(Navigator.prototype, k, { get: () => v, configurable: true });
  set("userAgent", ua); set("maxTouchPoints", touch);
  set("userAgentData", brands ? { brands, platform: platform ?? "Windows", mobile } : undefined);
  if (brave) set("brave", { isBrave: async () => true });
  if (arc) addEventListener("load", () => document.documentElement.style.setProperty("--arc-palette-title", "#fff"));
}
(async () => {
  const server = spawn("python3", [path.join(__dirname, "serve.py"), docs, PORT], { stdio: "ignore" });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    for (let i = 0; ; i++) try { await fetch(URL_); break; } catch (e) { if (i > 50) throw e; await new Promise((r) => setTimeout(r, 100)); }
    // data: object served as browsers.json, "real" for the file on disk, or a string for a broken body
    const open = async (who, data = FIX, opts = {}) => {
      const page = await browser.newPage({ reducedMotion: "reduce", ...opts });
      page.errors = []; page.outside = [];
      page.on("pageerror", (e) => page.errors.push(e.message));
      page.on("request", (r) => r.url().startsWith(URL_) || r.url().startsWith("data:") || page.outside.push(r.url()));
      if (data !== "real") await page.route("**/browsers.json", (r) => (data === null ? r.fulfill({ status: 404, body: "no" }) : r.fulfill({ body: typeof data === "string" ? data : JSON.stringify(data) })));
      if (who) await page.addInitScript(spoof, who);
      await page.goto(URL_, { waitUntil: "load" });
      if (opts.javaScriptEnabled !== false) await page.waitForSelector("html[data-ready]", { state: "attached", timeout: 15000 }).catch(() => {});
      if (who?.arc) await page.waitForTimeout(1000);
      return page;
    };
    const read = (page) => page.evaluate(() => ({ label: document.getElementById("get").textContent, href: document.getElementById("get").href, about: document.getElementById("about-get").textContent, steps: document.getElementById("steps").textContent, download: document.getElementById("get").hasAttribute("download"), issue: document.getElementById("ask-go").href }));
    for (const [name, who, label, href, about, steps, asked] of CASES) {
      const page = await open(who);
      const got = await read(page);
      ok(name, got.label === label && href.test(got.href) && about.test(got.about) && steps.test(got.steps) && got.download === /zip/.test(got.href) && (!asked || new URL(got.issue).searchParams.get("browser") === asked) && !page.errors.length && !page.outside.length, { ...got, errors: page.errors, outside: page.outside });
      if (name === "Safari") {
        await page.click("#get");
        await page.fill("[name=details]", "Tab groups & more, please");
        const q = new URL((await read(page)).issue);
        ok("support request is prefilled and visible", q.pathname.endsWith("/tab-sorter/issues/new") && q.searchParams.get("template") === "browser-support.yml" && q.searchParams.get("browser") === "Safari 19.0" && !q.searchParams.has("version") && q.searchParams.get("os") === "macOS" && q.searchParams.get("details") === "Tab groups & more, please" && (await page.inputValue("[name=browser]")) === "Safari 19.0", q.href);
      }
      if (name === "Garbage") {
        await page.selectOption("#browser", "firefox");
        ok("picking a browser by hand", (await read(page)).label === "Add to Firefox", await read(page));
        await page.selectOption("#browser", "opera");
        ok("picking a partial one gives no download button", (await read(page)).label === "Request support for Opera", await read(page));
        await page.selectOption("#browser", "tor");
        const tor = await read(page);
        ok("a browser we advise against offers no install", tor.label === "Pick a different browser" && /don't recommend/.test(tor.about) && !/Download|Load/.test(tor.steps) && (await page.locator(".set li", { hasText: "Tor Browser" }).locator("button").count()) === 0, tor);
        await page.selectOption("#browser", "other");
        ok("picking Not listed goes to the form", await page.evaluate(() => document.activeElement.name === "browser"));
      }
      await page.close();
    }
    const chrome = { ua: cr(150), brands: brands("Google Chrome", 150) };
    let page = await open(chrome, { browsers: FIX.browsers.map((b) => ({ ...b, storeUrl: "https://store.example/x" })) });
    let got = await read(page);
    ok("store listing wins over the zip", got.label === "Add to Chrome" && got.href === "https://store.example/x" && !got.download, got);
    ok("every status is listed with its own words", await page.evaluate(() => ["Supported", "Expected but not tested", "May not work properly", "Not supported"].every((t) => [...document.querySelectorAll(".set .chip")].some((c) => c.textContent === t))) && (await page.locator(".set li").count()) === FIX.browsers.length);
    await page.close();
    for (const [name, data] of [["missing", null], ["broken", "{nope"], ["empty", {}], ["null", "null"]]) {
      page = await open(chrome, data);
      got = await read(page);
      ok(`browser list ${name}: plain downloads stay, no claims`, zipC.test(got.href) && (await page.locator("#alt a[href*=firefox]").count()) === 1 && /didn't load/.test(await page.textContent("#list")) && !page.errors.length, { ...got, e: page.errors });
      await page.close();
    }
    page = await open(chrome, { browsers: [null, {}, { id: "chrome", name: "Chrome" }, { id: "x", name: "X", status: "supported", package: "weird" }, { id: "y", name: "Y", status: "great", package: "chromium", minVersion: 5 }] });
    got = await read(page);
    ok("entries with missing fields claim nothing", got.label === "Request support for Chrome" && !page.errors.length, { ...got, e: page.errors });
    await page.close();

    page = await open(null, FIX, { javaScriptEnabled: false });
    ok("no JavaScript: the download and the store link", (await page.locator("a[href$='chromium.zip']:visible").count()) > 0 && (await page.locator("a[href^='https://addons.mozilla.org/']:visible").count()) > 0);
    ok("no JavaScript: the browser's own video controls, with room under the picture", await page.locator("#film[controls]").evaluate((v) => v.clientHeight - v.clientWidth * 9 / 16 > 100) && !(await page.locator("#film-bar").isVisible()));
    await page.close();

    if (fs.existsSync(path.join(docs, "media/launch.mp4"))) {
      page = await open(chrome);
      const film = page.locator("#film");
      // The button changes its name a moment after the video starts or stops.
      const labelled = (name) => page.waitForFunction((name) => document.querySelector("#film-play").textContent === name, name, { timeout: 3000 }).then(() => true, () => false);
      ok("video waits to be asked", await film.evaluate((v) => v.paused && !v.autoplay && v.preload !== "auto"));
      const clear = () => page.evaluate(() => !document.querySelector("#film").controls && !document.querySelector("#film").textTracks.length && document.querySelector("#film-bar").getBoundingClientRect().top >= document.querySelector("#film").getBoundingClientRect().bottom);
      ok("nothing covers the captions in the video", await clear());
      ok("video plays", await film.evaluate(async (v) => {
        v.muted = true;
        await v.play();
        await new Promise((done) => setTimeout(done, 1500));
        return v.currentTime > 0.5 && v.videoWidth > 0 && !v.error;
      }).catch((e) => (console.log(e.message), false)));
      ok("pause button", await labelled("Pause"));
      await page.click("#film-play");
      ok("paused", await labelled("Play") && await film.evaluate((v) => v.paused));
      const says = (muted, name) => page.waitForFunction(([muted, name]) => document.querySelector("#film").muted === muted && document.querySelector("#film-mute").textContent === name, [muted, name], { timeout: 3000 }).then(() => true, () => false);
      await page.click("#film-mute");
      const loud = await says(false, "Mute");
      await page.click("#film-mute");
      ok("mute button turns the sound off and on", loud && await says(true, "Unmute"));
      await page.focus("#film-seek"); await page.keyboard.press("End"); await page.keyboard.press("Home");
      ok("slider moves the video", await film.evaluate((v) => v.currentTime < 0.2));
      await page.click("#film-full");
      ok("full screen keeps the controls under the video", await page.waitForFunction(() => document.fullscreenElement?.id === "player" && document.querySelector("#player.full"), null, { timeout: 3000 }).then(clear, () => false));
      await page.click("#film-full");
      ok("the button leaves full screen", await page.waitForFunction(() => !document.fullscreenElement && !document.querySelector("#player.full"), null, { timeout: 3000 }).then(() => true, () => false));
      await page.close();
    }
    for (const colorScheme of ["light", "dark"]) {
      page = await open(chrome, FIX, { colorScheme });
      const shots = await page.evaluate(() => Promise.all([...document.querySelectorAll(".shot img")].map(async (i) => { i.loading = "eager"; await i.decode().catch(() => {}); return [i.currentSrc.split("/").pop(), i.naturalWidth / i.naturalHeight - i.getAttribute("width") / i.getAttribute("height")]; })));
      ok(`screenshots follow the theme: ${colorScheme}`, shots.length === 3 && shots.every(([src, off]) => src.endsWith(`-${colorScheme}.png`) && Math.abs(off) < .01), shots);
      await page.close();
    }

    page = await open(chrome, FIX, { reducedMotion: "no-preference" });
    ok("demo opens messy", await page.evaluate(() => document.querySelector("#demo").classList.contains("messy")));
    await page.waitForTimeout(1800);
    ok("demo sorts itself", await page.evaluate(() => !document.querySelector("#demo").classList.contains("messy")));
    await page.focus("#replay"); await page.keyboard.press("Enter");
    ok("keyboard undo makes the mess again", (await page.textContent("#report")).startsWith("11 tabs, no groups"));
    await page.keyboard.press("Enter");
    ok("keyboard sort", (await page.textContent("#report")).startsWith("11 tabs, 4 groups"));
    await page.close();
    page = await open(chrome);
    ok("reduced motion opens sorted", await page.evaluate(() => !document.querySelector("#demo").classList.contains("messy")));
    ok("one h1, all images have alt", await page.evaluate(() => document.querySelectorAll("h1").length === 1 && [...document.images].every((i) => i.hasAttribute("alt"))));
    await page.close();

    // What search engines read. The addresses in it have to be real files, and the length has to be the video's.
    page = await open(chrome);
    const seo = await page.evaluate(async () => {
      const film = document.querySelector("#film");
      if (!film.duration) await new Promise((done) => { film.onloadedmetadata = film.onerror = done; film.preload = "metadata"; film.load(); });
      return { title: document.title.length, about: document.querySelector("meta[name=description]").content.length, data: JSON.parse(document.querySelector("script[type='application/ld+json']").textContent), seconds: Math.round(film.duration) };
    });
    ok("title and description fit in a search result", seo.title <= 60 && seo.about <= 160, seo);
    ok("structured data has the video's real length", seo.data.find((d) => d["@type"] === "VideoObject").duration === `PT${seo.seconds}S`, seo);
    const home = "https://ericxu1070.github.io/tab-sorter/";
    const listed = [...JSON.stringify(seo.data).split('"'), ...fs.readFileSync(path.join(docs, "sitemap.xml"), "utf8").split(/[<>]/)].filter((s) => s.startsWith(home)).map((s) => s.slice(home.length) || "index.html");
    ok("sitemap and structured data point at real files", listed.length === 6 && listed.every((f) => fs.existsSync(path.join(docs, f))), listed);
    await page.close();

    const policy = path.join(docs, "..", "PRIVACY.md");
    if (fs.existsSync(policy)) {
      page = await open(null); await page.goto(URL_ + "privacy.html");
      const said = (await page.textContent("main")).replace(/\s+/g, " ");
      const missing = fs.readFileSync(policy, "utf8").split("\n").slice(1).map((l) => l.replace(/^(#+|-) /, "").replace(/\*\*|`/g, "").trim()).filter((l) => l && !said.includes(l));
      ok("privacy page says everything PRIVACY.md does", !missing.length, missing);
      await page.close();
    }
    for (const file of ["", "privacy.html", "privacy-edge.html"]) for (const width of [320, 390, 768, 1000, 1440, 2200]) {
      page = await browser.newPage({ viewport: { width, height: 900 } });
      if (!fs.existsSync(path.join(docs, "browsers.json"))) await page.route("**/browsers.json", (r) => r.fulfill({ body: JSON.stringify(FIX) }));
      await page.goto(URL_ + file); await page.waitForTimeout(600);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      ok(`no sideways scroll: ${file || "index"} at ${width}`, wide <= 0, wide);
      await page.close();
    }
    // Contrast of every visible piece of text, both themes.
    for (const file of ["", "privacy.html", "privacy-edge.html"]) for (const colorScheme of ["light", "dark"]) {
      page = await open(chrome, FIX, { colorScheme });
      if (file) await page.goto(URL_ + file); await page.waitForTimeout(500);
      const low = await page.evaluate(() => {
        const rgb = (c) => c.match(/[\d.]+/g).map(Number);
        const L = (c) => rgb(c).slice(0, 3).map((v) => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
        const back = (n) => { for (; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if ((rgb(c)[3] ?? 1) > 0) return c; } };
        return [...document.querySelectorAll("body *")].filter((n) => n.checkVisibility() && [...n.childNodes].some((t) => t.nodeType === 3 && t.data.trim())).map((n) => { const [a, b] = [L(getComputedStyle(n).color), L(back(n))].sort((x, y) => y - x); return [n.textContent.slice(0, 30), (a + .05) / (b + .05)]; }).filter(([, r]) => r < 4.5);
      });
      ok(`contrast AA: ${file || "index"} ${colorScheme}`, !low.length, low);
      await page.close();
    }
    const real = path.join(docs, "browsers.json");
    if (fs.existsSync(real)) {
      const all = JSON.parse(fs.readFileSync(real)).browsers;
      page = await open(chrome, "real");
      ok("the real browser list shows everyone", (await page.locator(".set li").count()) === all.length && !page.errors.length, page.errors);
      const labels = await page.evaluate(async (ids) => ids.map((id) => { const s = document.getElementById("browser"); s.value = id; s.onchange({ target: s }); return [id, document.getElementById("get").textContent]; }), all.map((b) => b.id));
      ok("only supported or expected ones, not advised against, get a download button", labels.every(([id, l]) => /^(Download|Add)/.test(l) === all.some((b) => b.id === id && b.advise !== false && ["supported", "expected"].includes(b.status))), labels);
      await page.close();
    } else console.log("SKIP real browsers.json isn't there yet");
  } finally { await browser.close(); server.kill(); }
  console.log(bad ? `${bad} failed` : "all passed");
  process.exit(bad ? 1 : 0);
})();
