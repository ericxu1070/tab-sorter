#!/usr/bin/env python3
"""Serves a docs folder under /tab-sorter/, like GitHub Pages does. Usage: serve.py DOCS PORT"""
import functools, http.server, sys
docs, port = sys.argv[1], int(sys.argv[2])
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        return super().translate_path(path[len("/tab-sorter"):]) if path.startswith("/tab-sorter/") else "/nonexistent"
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(H, directory=docs)).serve_forever()
