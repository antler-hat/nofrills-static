#!/usr/bin/env python3
"""Open the static site through localhost so YouTube receives a web referrer."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

handler = partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parent))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
    url = f"http://localhost:{server.server_port}/#videos"
    print(f"No Frills preview: {url}", flush=True)
    print("Keep this window open while previewing. Press Control-C to stop.", flush=True)
    if not webbrowser.open(url):
        print(f"Open this address in your browser: {url}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
