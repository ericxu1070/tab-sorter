#!/usr/bin/env python3
"""Pack the extension for each browser, or export the public source.

python3 build.py                write docs/downloads/tab-sorter-{chromium,firefox}.zip
python3 build.py --out DIR      write them to DIR instead, with a third one to submit to Edge Add-ons
python3 build.py --source DIR   also copy the public source to DIR, which must be empty or not exist
"""
import argparse, json, pathlib, re, shutil, sys, zipfile

ROOT = pathlib.Path(__file__).resolve().parent
PAGES = ["popup.html", "welcome.html", "import.html"]
LOCALES = sorted(p.relative_to(ROOT).as_posix() for p in ROOT.glob("_locales/*/messages.json"))
EXTENSION = [*LOCALES, "backup.js", "i18n.js", "import.html", "import.js", "links.js", "popup.css", "popup.html", "popup.js", "profiles.js", "rules.js", "sites.js", "sort.js",
             "theme.css", "welcome.css", "welcome.html", "welcome.js", "icons/icon-16.png", "icons/icon-32.png", "icons/icon-48.png", "icons/icon-128.png",
             "icons/icon.svg", "LICENSE", "THIRD_PARTY.md"]
SOURCE = [*EXTENSION, "manifest.json", "build.py", "update-sites.py", "README.md", "PRIVACY.md", "AGENTS.md", "CLAUDE.md", ".gitignore", ".github", "design", "docs", "icons", "tests"]
JUNK = re.compile(r"(^|/)(__pycache__|\.DS_Store|prof-[^/]*|chk-[^/]*\.png)(/|$)")
PRIVATE = []  # files that never leave this folder
TERMS = []  # regular expressions that must not appear in anything built
# Lines naming a private file are dropped from everything built, so keep each such reference on a line of its own.
DROP = re.compile("|".join(re.escape(pathlib.PurePath(p).name) for p in PRIVATE) or r"(?!)")


def clean(path):
    data = (ROOT / path).read_bytes()
    try:
        text = data.decode()
    except UnicodeDecodeError:
        return data
    return "".join(line for line in text.splitlines(keepends=True) if not DROP.search(line)).encode()


def manifest(browser):
    m = json.loads(clean("manifest.json"))
    if browser == "edge":
        # Partner Center wants a full listing for every language it finds behind a translated description.
        m["description"] = json.loads(clean("_locales/en/messages.json"))["ext_description"]["message"]
    if browser != "firefox":
        del m["browser_specific_settings"], m["background"]["scripts"]
    else:
        del m["minimum_chrome_version"], m["background"]["service_worker"]
    return m


def package(browser):
    m = manifest(browser)
    files = {path: clean(path) for path in EXTENSION}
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


def check(files, where):
    """Stop if anything private is in these files. In pictures and video, only terms too long to turn up by chance."""
    for path, data in files.items():
        try:
            text, terms = data.decode(), TERMS
        except UnicodeDecodeError:
            text, terms = data.decode("latin-1"), [t for t in TERMS if re.fullmatch(r"[\w -]{6,}", t)]
        for term in terms:
            if hit := re.search(term, f"{path}\n{text}", re.I):
                sys.exit(f"{where}: private term {hit[0]!r} in {path}")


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


def source():
    files = {}
    for name in SOURCE:
        top = ROOT / name
        for p in sorted(top.rglob("*")) if top.is_dir() else [top]:
            path = p.relative_to(ROOT).as_posix()
            if p.is_file() and not JUNK.search(path) and path not in PRIVATE:
                files[path] = clean(path)
    return files


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("--out", type=pathlib.Path, default=ROOT / "docs/downloads")
    args.add_argument("--source", type=pathlib.Path)
    args = args.parse_args()
    built = {browser: package(browser) for browser in ("chromium", "firefox", *(["edge"] if args.out != ROOT / "docs/downloads" else []))}
    for browser, files in built.items():
        check(files, browser)
    for browser, files in built.items():
        write_zip(files, args.out / f"tab-sorter-{browser}.zip")
    if args.out == ROOT / "docs/downloads":
        edge_privacy()
    if args.source:
        if args.source.exists() and any(args.source.iterdir()):
            sys.exit(f"{args.source} isn't empty")
        files = source()
        check(files, "source")
        for path, data in files.items():
            target = args.source / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
            shutil.copymode(ROOT / path, target)
        print(args.source, len(files), "files")
        left = {p.name for p in ROOT.iterdir()} - {pathlib.PurePath(p).parts[0] for p in SOURCE} - {".git"}
        print("Left out:", ", ".join(sorted(left)))
