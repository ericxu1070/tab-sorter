// The one place that names the public repo.
const REPO = "https://github.com/ericxu1070/tab-sorter";
const SYSTEMS = { mac: "macOS", win: "Windows", linux: "Linux", cros: "ChromeOS", android: "Android", openbsd: "OpenBSD" };

async function browserName() {
  const info = await chrome.runtime.getBrowserInfo?.(); // Firefox
  if (info) return `${info.name} ${info.version}`;
  const brands = (navigator.userAgentData?.brands ?? []).filter(({ brand }) => !/not.a.brand/i.test(brand));
  const own = brands.find(({ brand }) => brand !== "Chromium") ?? brands[0];
  return own ? `${own.brand} ${own.version}` : "";
}

// A new GitHub issue with the form filled in. Only versions and the system: never sites, titles or groups.
async function openIssue(template) {
  const { os } = (await chrome.runtime.getPlatformInfo?.()) ?? {};
  const fields = new URLSearchParams({ template: `${template}.yml`, browser: await browserName(), version: chrome.runtime.getManifest().version, os: SYSTEMS[os] ?? os ?? "" });
  await chrome.tabs.create({ url: `${REPO}/issues/new?${fields}` });
}
