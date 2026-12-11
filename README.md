# No Frills — static website

A standalone recreation of https://nofrills.webflow.io/, captured December 11, 2026. Plain HTML, CSS, and a small JavaScript video carousel. No installation or build step, framework, Tailwind runtime, Webflow scripts, or jQuery. Images and icons are stored locally; fonts are system fonts.

## Preview

From this directory:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000. Use an HTTP server for YouTube playback; opening the HTML as a file can cause player restrictions.

## Edit

- `index.html`: all content, links, album information, and eight video IDs/titles.
- `styles.css`: layout and responsive styling, matched to the original site.
- `script.js`: video selection, wraparound previous/next controls, and arrow keys.
- `assets/`: the original band photo, album artwork, and icons.

Under 480px, the page uses the original stacked album layout and YouTube channel link instead of the carousel. Without JavaScript, the first embedded video and a channel link remain available. The original Embedly video URLs are retained because direct YouTube embeds fail for some of these videos. Only one provider iframe is used, and changing videos unloads the previous player.

## Verify

With Node.js installed:

```sh
node --test test.mjs
```

Checks local asset references and anchor targets, absence of the Webflow runtime, all eight video choices, carousel wraparound, keyboard behavior, and accessible state updates.

## Deploy

Upload `index.html`, `styles.css`, `script.js`, and `assets/` together to any static web host. Deploy these files at the same relative paths; there are no server routes or build settings. `README.md` and `test.mjs` do not need to be uploaded.

The existing Webflow site and hosting account have not been changed. The `webflow.io` subdomain stays with Webflow; use your own domain or the new host's URL when you migrate. Deploy and check the new URL before removing the old site.

The source's May 8, 2026 show listing is preserved verbatim, including the unlinked word “tickets.” Update this in `index.html` if it should change. External music/social/newsletter links are preserved. YouTube playback and those services still require internet access. The old Webflow-injected Google Analytics scripts are omitted; the existing Google site-verification metadata is preserved.

Browser checks cover desktop and phone layout, local images, navigation, and video selection. The carousel uses the original Embedly URLs, including their YouTube parameters, for the initial player and every selection. Browser verification confirmed all eight players load, next wraps back to the first video, and The Day-to-Day advances past 16 seconds with playback active. Full-length playback of all eight videos was not checked. External playback still depends on Embedly and YouTube.
