# No Frills — static website

A standalone recreation of https://nofrills.webflow.io/, captured December 11, 2026. Plain HTML and CSS with a responsive video grid. No installation or build step, framework, Tailwind runtime, Webflow scripts, jQuery, or Embedly. Images and icons are stored locally; fonts are system fonts.

## Preview

**On macOS, double-click `Preview.command` in Finder.** It starts a server on an available local port and opens the site at `http://localhost:PORT/`. Keep its Terminal window open while previewing; press Control-C to stop it. This helper needs Python 3, but adds no dependency to the deployed website.

Alternatively, from this directory:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open **http://localhost:8000**. The page automatically redirects `127.0.0.1` previews to `localhost`, keeping the port, path, query, and hash: in browser testing, YouTube rejected The Day-to-Day at `http://127.0.0.1:8000` but played the same direct embed at `http://localhost:8000`. The server can remain bound to `127.0.0.1`; the browser URL determines the referring host. Without JavaScript, open the `localhost` URL directly.

Opening `index.html` directly as a `file://` URL does not supply the HTTP referrer YouTube requires. Use the local web server above or deploy to your own HTTPS website. See [YouTube's embed requirements](https://developers.google.com/youtube/terms/required-minimum-functionality#embedded-player-api-client-identity).

## Edit

- `index.html`: home page with band photo, introduction, newsletter, and section links.
- `music.html`, `videos.html`, `shows.html`, `etc.html`: individual sections. Every page has a navigation bar; video IDs/titles live in `videos.html`.
- `styles.css`: layout and responsive styling, matched to the original site.
- `assets/`: the original band photo, album artwork, and icons.

Videos appear in two columns, collapsing to one column at 767px and below, with a title above each player. All eight direct YouTube embeds work without JavaScript and use lazy loading to defer offscreen players. The album layout stacks below 480px.

## Verify

With Node.js installed:

```sh
node --test test.mjs
python3 -m unittest test_preview.py
```

Checks local asset references and anchor targets, absence of Webflow and Embedly dependencies, all eight titled video embeds, and responsive grid styling.

## Deploy

Upload all five HTML pages, `styles.css`, and `assets/` together to any static web host. Deploy these files at the same relative paths; there are no server routes or build settings. `Preview.command`, `README.md`, `test.mjs`, and `test_preview.py` do not need to be uploaded.

The existing Webflow site and hosting account have not been changed. The `webflow.io` subdomain stays with Webflow; use your own domain or the new host's URL when you migrate. Deploy and check the new URL before removing the old site.

The Shows section currently says “None right now.” Update this in `shows.html` when a show is announced. External music/social/newsletter links are preserved. YouTube playback and those services still require internet access. The old Webflow-injected Google Analytics scripts are omitted; the existing Google site-verification metadata is preserved.

External video playback depends only on YouTube. The clone does not load Webflow scripts, styles, images, fonts, or Embedly URLs.

The previous carousel was verified playing all eight videos locally. Playback in the new grid and production hosting have not been checked.
