const $ = (id) => document.getElementById(id);
const latest = async () => (await chrome.storage.local.get({ history: [] })).history[0]?.id;

$("file").onchange = async ({ target }) => {
  const [file] = target.files;
  if (!file) return;
  $("undo").hidden = true;
  try {
    await ready;
    if (file.size > 5e6) throw Error(say("file_too_big"));
    const settings = readBackup(await file.text());
    const before = await latest();
    await chrome.runtime.sendMessage({ restore: settings });
    const step = await latest();
    if (step === before) return void ($("said").textContent = say("same_settings"));
    const sites = Object.keys(settings.learned).length;
    $("said").textContent = sayN("import_done", sites);
    $("undo").hidden = false;
    $("undo").onclick = async () => {
      const said = await chrome.runtime.sendMessage({ undo: step });
      $("undo").hidden = true;
      $("said").textContent = said === say("undone") ? say("import_undone") : said;
    };
  } catch (e) {
    $("said").textContent = `${e.message} ${say("nothing_changed")}`;
  } finally {
    target.value = ""; // so the same file can be chosen again
  }
};
