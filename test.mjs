import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const pages = Object.fromEntries(['index', 'music', 'videos', 'shows', 'etc'].map(name => [name, readFileSync(new URL(`./${name}.html`, import.meta.url), 'utf8')]));
const html = pages.videos;

test('IP preview redirects to localhost with port, path, query, and hash preserved', () => {
  const redirect = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  for (const href of ['http://127.0.0.1:8000/?preview=1#videos', 'http://127.0.0.1:9000/band/']) {
    let destination;
    runInNewContext(redirect, {
      URL,
      location: { href, hostname: new URL(href).hostname, replace(value) { destination = value; } }
    });
    assert.equal(destination, href.replace('127.0.0.1', 'localhost'));
  }
  for (const href of ['http://localhost:8000/', 'https://nofrills.example/']) {
    runInNewContext(redirect, {
      URL,
      location: { href, hostname: new URL(href).hostname, replace() { assert.fail('Unexpected redirect'); } }
    });
  }
  assert.ok(html.indexOf('<script>') < html.indexOf('<iframe'));
});

test('page has local assets, valid anchors, all eight videos, and no Webflow or Embedly runtime', () => {
  for (const [name, page] of Object.entries(pages)) {
    const ids = new Set([...page.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
    for (const [, anchor] of page.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(anchor), anchor);
    for (const [, asset] of page.matchAll(/(?:src|href)="((?:assets\/|styles\.|script\.)[^"]+)"/g)) {
      assert.ok(existsSync(new URL(asset, import.meta.url)), asset);
    }
    const nav = page.match(/<nav class="nav"[\s\S]*?<\/nav>/)[0];
    for (const target of Object.keys(pages)) assert.ok(nav.includes(`href="${target}.html"`));
    assert.ok(nav.includes(`href="${name}.html" class="link" aria-current="page"`));
    assert.ok(!page.includes('src="script.js"'));
    assert.equal(page.includes('class="video-grid"'), name === 'videos');
  }
  assert.ok(pages.index.indexOf('class="home-links"') > pages.index.indexOf('Join the'));
  for (const section of ['music', 'videos', 'shows', 'etc']) {
    assert.ok(pages[section].includes(`id="${section}"`));
    assert.ok(!pages.index.includes(`id="${section}"`));
  }
});

test('all eight videos have headings and lazy-loaded direct players', () => {
  const videos = [...html.matchAll(/<article class="video-item">\s*<h3>([^<]+)<\/h3>\s*<iframe ([^>]+)><\/iframe>\s*<\/article>/g)];
  assert.equal(videos.length, 8);
  const expectedIDs = ['YOSo15clfDg', 'CWYCi7vy2go', 'acl00z_vLMU', 'g1aoJ2pAqcA', 'vfmtMuqq17M', 'HOYsIFMA10I', '6cSRiDVHZwc', 'GYS0HtJYTcA'];
  videos.forEach(([, title, attributes], index) => {
    assert.ok(attributes.includes(`src="https://www.youtube.com/embed/${expectedIDs[index]}"`));
    assert.ok(attributes.includes(`title="No Frills - ${title} (Official Music Video)"`));
    assert.ok(attributes.includes('loading="lazy"'));
    assert.ok(attributes.includes('referrerpolicy="strict-origin-when-cross-origin"'));
    assert.ok(attributes.includes('allowfullscreen'));
  });
  assert.doesNotMatch(html, /webflow|embedly|jquery|website-files|data-embed|[?&]key=|carousel|video-controls/i);
});

test('video grid has two columns, collapses to one, and keeps widescreen players visible', () => {
  const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.video-grid\s*\{[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(max-width: 767px\)\s*\{\s*\.video-grid\s*\{ grid-template-columns: 1fr;/);
  assert.match(css, /\.video-item iframe\s*\{[^}]*width: 100%;[^}]*aspect-ratio: 16 \/ 9;/);
  assert.doesNotMatch(css, /\.video-(?:grid|item)[^{]*\{[^}]*display: none/);
});
