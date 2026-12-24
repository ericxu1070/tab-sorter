// The settings file: what goes in it, and a strict check of one coming back.
const BACKUP = ["learned", "off", "names", "siteNames", "groups", "perSite"];

const makeBackup = () =>
  JSON.stringify({ app: "tab-sorter", format: 1, version: chrome.runtime.getManifest().version, settings: Object.fromEntries(BACKUP.map((name) => [name, prefs[name]])) }, null, 2);

// Returns the settings, or throws an Error whose message can be shown as is.
function readBackup(text) {
  const need = (fine, message) => {
    if (!fine) throw Error(message);
  };
  const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  const only = (v, keys) => isObject(v) && Object.keys(v).length === keys.length && keys.every((k) => Object.hasOwn(v, k));
  const isTitle = (v) => typeof v === "string" && !!v.trim() && v.length <= 200 && !/[\p{Cc}]/u.test(v);
  const isBuiltIn = (v) => RULES.some(([title]) => title === v);
  const isKey = (v) => v.length <= 2000 && v !== "__proto__" && /^(file:|[^\s/?#@]+)(\/[^\s/?#]+)*$/u.test(v);
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    throw Error(say("not_backup"));
  }
  need(isObject(file) && file.app === "tab-sorter", say("not_backup"));
  need(file.format === 1, say("backup_newer"));
  const { settings } = file;
  need(only(settings, BACKUP), say("backup_shape"));
  const { learned, off, names, siteNames, groups, perSite } = settings;
  need(isObject(learned) && Object.keys(learned).length <= 20000, say("backup_taught"));
  for (const [key, v] of Object.entries(learned))
    need(isKey(key) && only(v, ["title", "color"]) && isTitle(v.title) && COLORS.includes(v.color), say("backup_site", key.slice(0, 60)));
  need(Array.isArray(off) && off.length <= 5000 && off.every(isTitle), say("backup_off"));
  need(isObject(names) && Object.entries(names).every(([title, name]) => isBuiltIn(title) && isTitle(name)), say("backup_names"));
  need(isObject(siteNames) && Object.entries(siteNames).every(([label, name]) => isKey(label) && !label.includes("/") && isTitle(name)), say("backup_names"));
  need(groups === null || (Array.isArray(groups) && groups.length > 0 && new Set(groups).size === groups.length && groups.every(isBuiltIn)), say("backup_groups"));
  need(typeof perSite === "boolean", say("backup_repeat"));
  return { learned, off, names, siteNames, groups, perSite };
}
