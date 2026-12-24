// The words people see come from _locales, in the browser's language. $1, $2 in a message are filled in here.
const LANG = chrome.i18n.getMessage("lang");
const RTL = /^(ar|fa|he|ur)\b/.test(LANG);
const PLURAL = new Intl.PluralRules(LANG);
// In a right-to-left sentence, a name or address written the other way must not pull its neighbours along.
const say = (key, ...parts) => chrome.i18n.getMessage(key, parts.map((p) => (RTL ? `\u2068${p}\u2069` : `${p}`)));
// A message that counts has one version per plural form of the language: key_one, key_few, key_other. $1 is the number.
const sayN = (key, n, ...parts) => say(`${key}_${PLURAL.select(n)}`, n, ...parts) || say(`${key}_other`, n, ...parts);
const listOut = (parts) => new Intl.ListFormat(LANG).format(parts);

if (typeof document !== "undefined") {
  Object.assign(document.documentElement, { lang: LANG, dir: RTL ? "rtl" : "ltr" });
  for (const node of document.querySelectorAll("[data-t]")) node.textContent = say(node.dataset.t);
  for (const node of document.querySelectorAll("[data-t-label]")) node.ariaLabel = say(node.dataset.tLabel);
}
