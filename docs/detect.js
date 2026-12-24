// Works out which browser this is from what it says about itself. No network, no storage.
// Returns { id, name, version, engine, mobile, os, sure }. sure is false when others look exactly the same.
function detectBrowser(env) {
  const { ua = "", brands = [], platform = "", uaMobile = false, touch = 0, brave = false, arc = false } = env;
  const os = /iPhone|iPod/.test(ua) ? "iOS" : /iPad/.test(ua) || (/Macintosh/.test(ua) && touch > 1) ? "iPadOS"
    : /Android/.test(ua) || platform === "Android" ? "Android" : /CrOS/.test(ua) ? "ChromeOS" : /Windows/.test(ua) ? "Windows"
    : /Mac OS X|Macintosh/.test(ua) ? "macOS" : /Linux|X11/.test(ua) ? "Linux" : platform;
  const mobile = uaMobile || ["iOS", "iPadOS", "Android"].includes(os) || /\bMobile\b/.test(ua);
  const found = (id, name, version, engine, sure = true) => ({ id, name, version: String(version || ""), engine, mobile, os, sure });

  // 1. Client hint brands. Chromium mixes in a made-up "Not A Brand" entry on purpose.
  const real = brands.filter(({ brand }) => !/^nota?brand$/i.test(brand.replace(/[^a-z]/gi, "")));
  const chromium = real.find(({ brand }) => brand === "Chromium")?.version;
  const own = real.find(({ brand }) => !["Chromium", "Google Chrome", "HeadlessChrome", "Android WebView"].includes(brand));
  if (own) {
    const known = BRANDS.find(([, , pattern]) => pattern.test(own.brand));
    return known ? found(known[0], known[1], own.version, "chromium")
      : found(own.brand.toLowerCase().replace(/[^a-z0-9]+/g, "-"), own.brand, own.version, "chromium");
  }

  // 2. The user agent string. Order matters: nearly all of these also say Chrome or Safari.
  for (const [id, name, , token, engine = "chromium"] of BRANDS) {
    const hit = token && ua.match(token);
    if (hit) return found(id, name, hit[1], engine);
  }

  // 3. Quirks, for browsers that otherwise claim to be Chrome.
  const chrome = ua.match(/(?:Headless)?Chrome\/(\d+)/)?.[1] || chromium;
  if (chrome) {
    if (brave) return found("brave", "Brave", chrome, "chromium");
    if (arc) return found("arc", "Arc", chrome, "chromium");
    // Builds without Google's name on them: Chromium itself, or something made from it.
    const plain = chromium && !real.some(({ brand }) => brand !== "Chromium");
    return found(plain ? "chromium" : "chrome", plain ? "Chromium" : "Chrome", chrome, "chromium", false);
  }
  const firefox = ua.match(/Firefox\/(\d+)/)?.[1];
  if (firefox) return found("firefox", "Firefox", firefox, "firefox", false);
  const safari = /Safari\//.test(ua) && ua.match(/Version\/([\d.]+)/)?.[1];
  if (safari) return found("safari", "Safari", safari, "webkit");
  return found("", "", "", "");
}

// id, name, client hint brand, user agent token, engine
const BRANDS = [
  ["opera-gx", "Opera GX", /^Opera GX$/i, /(?:OPRGX|OPX)\/(\d+)/],
  ["opera-air", "Opera Air", /^Opera Air$/i],
  ["opera", "Opera", /^Opera$/i, /(?:OPR|OPT|OPiOS)\/(\d+)/],
  ["edge", "Edge", /^Microsoft Edge$/i, /Edg(?:e|A|iOS)?\/(\d+)/],
  ["samsung-windows", "Samsung Browser", /^Samsung ?(Internet|Browser)$/i, /SamsungBrowser\/(\d+)/],
  ["vivaldi", "Vivaldi", /^Vivaldi$/i, /Vivaldi\/([\d.]+)/],
  ["brave", "Brave", /^Brave( Browser)?$/i, /Brave(?: Chrome)?\/(\d+)/],
  ["yandex", "Yandex Browser", /^Ya(ndex ?)?(Browser)?$/i, /YaBrowser\/([\d.]+)/],
  ["whale", "Naver Whale", /Whale/i, /Whale\/([\d.]+)/],
  ["duckduckgo", "DuckDuckGo", /^DuckDuckGo$/i, /(?:Ddg|DuckDuckGo)\/([\d.]+)/, "webkit"],
  ["waterfox", "Waterfox", /^Waterfox$/i, /Waterfox\/([\d.]+)/, "firefox"],
  ["palemoon", "Pale Moon", /^Pale ?Moon$/i, /PaleMoon\/([\d.]+)/, "firefox"],
  ["seamonkey", "SeaMonkey", /^SeaMonkey$/i, /SeaMonkey\/([\d.]+)/, "firefox"],
  ["firefox", "Firefox", /^Firefox$/i, /FxiOS\/(\d+)/, "firefox"],
  ["chrome", "Chrome", /^Chrome$/i, /CriOS\/(\d+)/],
];

async function readBrowser() {
  const data = navigator.userAgentData;
  return detectBrowser({
    ua: navigator.userAgent,
    brands: data?.brands ?? [],
    platform: data?.platform ?? "",
    uaMobile: !!data?.mobile,
    touch: navigator.maxTouchPoints,
    brave: !!(await navigator.brave?.isBrave?.().catch(() => false)),
    // Arc adds its theme colors to every page as CSS variables.
    arc: !!getComputedStyle(document.documentElement).getPropertyValue("--arc-palette-title"),
  });
}
