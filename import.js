const $ = (id) => document.getElementById(id);
const latest = async () => (await chrome.storage.local.get({ history: [] })).history[0]?.id;

$("file").onchange = async ({ target }) => {
  const [file] = target.files;
  if (!file) return;
  $("undo").hidden = true;
  try {
    await ready;
    if (file.size > 5e6) throw Error("That file is too big to be a TabsForTabs backup.");
    const settings = readBackup(await file.text());
    const before = await latest();
    await chrome.runtime.sendMessage({ restore: settings });
    const step = await latest();
    if (step === before) return void ($("said").textContent = "Those are the settings you already have.");
    const sites = Object.keys(settings.learned).length;
    $("said").textContent = `Done. ${sites} taught ${sites === 1 ? "site" : "sites"} imported, and your tabs are sorted.`;
    $("undo").hidden = false;
    $("undo").onclick = async () => {
      const said = await chrome.runtime.sendMessage({ undo: step });
      $("undo").hidden = true;
      $("said").textContent = said === "Undone." ? "Undone. Your settings are back to how they were." : said;
    };
  } catch (e) {
    $("said").textContent = `${e.message} Nothing changed.`;
  } finally {
    target.value = ""; // so the same file can be chosen again
  }
};
