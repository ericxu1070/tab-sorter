#!/usr/bin/env python3
"""Pack the extension for each browser.

python3 scripts/build.py             write docs/downloads/tab-sorter-{chromium,firefox}.zip
python3 scripts/build.py --out DIR   write them to DIR instead, with a third one to submit to Edge Add-ons
"""
import argparse, json, pathlib, re, sys, zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
EXTENSION = ROOT / "extension"
PAGES = ["popup.html", "welcome.html", "import.html"]


def manifest(browser):
    m = json.loads((EXTENSION / "manifest.json").read_text())
    if browser == "edge":
        # Partner Center wants a full listing for every language it finds behind a translated description.
        m["description"] = json.loads((EXTENSION / "_locales/en/messages.json").read_text())["ext_description"]["message"]
    if browser != "firefox":
        del m["browser_specific_settings"], m["background"]["scripts"]
    else:
        del m["minimum_chrome_version"], m["background"]["service_worker"]
    return m


def package(browser):
    m = manifest(browser)
    files = {p.relative_to(EXTENSION).as_posix(): p.read_bytes() for p in EXTENSION.rglob("*") if p.is_file() and not p.name.startswith(".")}
    files |= {name: (ROOT / name).read_bytes() for name in ("LICENSE", "THIRD_PARTY.md")}
    if norwegian := files.get("_locales/no/messages.json"):
        files["_locales/nb/messages.json"] = norwegian  # the store calls it no, but browsers set to Norwegian look for nb
    files["manifest.json"] = (json.dumps(m, indent=2) + "\n").encode()
    # Everything the manifest, the pages and the service worker load has to be in the zip.
    needs = [*m["icons"].values(), *m["action"]["default_icon"].values(), *m["background"].get("scripts", [m["background"].get("service_worker")])]
    for page in PAGES:
        needs += re.findall(r'<(?:script|link)[^>]*(?:src|href)="([^"]+)"', files[page].decode())
    for call in re.findall(r"importScripts\((.*?)\);", files["sort.js"].decode()):
        needs += re.findall(r'"([^"]+)"', call)
    if missing := sorted(set(needs) - set(files)):
        sys.exit(f"{browser}: not in the zip: {', '.join(missing)}")
    return files


def write_zip(files, target):
    target.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(target, "w") as z:
        for path in sorted(files):
            info = zipfile.ZipInfo(path, (2026, 1, 1, 0, 0, 0))  # a fixed date, so the same files make the same zip
            info.create_system, info.external_attr, info.compress_type = 3, 0o644 << 16, zipfile.ZIP_DEFLATED
            z.writestr(info, files[path], compresslevel=9)
    print(target, target.stat().st_size, "bytes")


def edge_privacy():
    """The same policy for Edge Add-ons, whose rules want it to speak about Edge and not about other stores."""
    text = (ROOT / "docs/privacy.html").read_text()
    for old, new in [(r" TabsForTabs's use of information received from Google APIs[^<]*", ""), ("<title>TabsForTabs privacy", "<title>TabsForTabs for Microsoft Edge privacy"),
                     ("Privacy policy. Last", "Privacy policy for TabsForTabs on Microsoft Edge. Last"), (r"tab-sorter/privacy\.html", "tab-sorter/privacy-edge.html"),
                     ("  <!-- Down to[^\n]*", "  <!-- Made from privacy.html by build.py; do not edit. -->")]:
        text, n = re.subn(old, new, text)
        assert n == 1, f"privacy.html changed: {old}"
    (ROOT / "docs/privacy-edge.html").write_text(text)


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("--out", type=pathlib.Path, default=ROOT / "docs/downloads")
    args = args.parse_args()
    built = {browser: package(browser) for browser in ("chromium", "firefox", *(["edge"] if args.out != ROOT / "docs/downloads" else []))}
    for browser, files in built.items():
        write_zip(files, args.out / f"tab-sorter-{browser}.zip")
    if args.out == ROOT / "docs/downloads":
        edge_privacy()
