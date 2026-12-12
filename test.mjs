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
  assert.ok(html.indexOf('<script>') < html.indexOf('id="video-player"'));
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
    assert.equal(page.includes('src="script.js"'), name === 'videos');
    assert.equal(page.includes('id="video-player"'), name === 'videos');
  }
  assert.ok(pages.index.indexOf('class="home-links"') > pages.index.indexOf('Join the'));
  for (const section of ['music', 'videos', 'shows', 'etc']) {
    assert.ok(pages[section].includes(`id="${section}"`));
    assert.ok(!pages.index.includes(`id="${section}"`));
  }
  const videos = [...html.matchAll(/data-video="([^"]+)"/g)].map(match => match[1]);
  assert.equal(videos.length, 8);
  assert.equal(new Set(videos).size, 8);
  assert.doesNotMatch(html, /webflow|embedly|jquery|website-files|data-embed|[?&]key=/i);
  assert.match(html, /<noscript>/);
  const firstEmbed = html.match(/id="video-player" src="([^"]+)"/)[1];
  assert.equal(firstEmbed, `https://www.youtube.com/embed/${videos[0]}`);
  assert.match(html, /referrerpolicy="strict-origin-when-cross-origin"/);
  assert.doesNotMatch(readFileSync(new URL('./script.js', import.meta.url), 'utf8'), /embedly|data-embed|dataset\.embed/i);
});

test('carousel wraps, selects every video, updates accessibility, and ignores unrelated keys', () => {
  function element() {
    return { attributes: {}, events: {}, hidden: true,
      setAttribute(key, value) { this.attributes[key] = value; },
      addEventListener(key, callback) { this.events[key] = callback; } };
  }
  const buttons = [...html.matchAll(/data-video="([^"]+)" data-title="([^"]+)"/g)]
    .map(([, video, title]) => Object.assign(element(), { dataset: { video, title } }));
  buttons[0].setAttribute('aria-pressed', 'true');
  const elements = Object.fromEntries(['.slider', '#video-player', '#video-status', '#previous-video', '#next-video', '.video-controls'].map(key => [key, element()]));
  runInNewContext(readFileSync(new URL('./script.js', import.meta.url), 'utf8'), {
    document: { querySelector: selector => elements[selector], querySelectorAll: () => buttons }
  });
  assert.equal(elements['.video-controls'].hidden, false);
  const player = elements['#video-player'];
  function expectVideo(index) {
    const embed = new URL(player.src);
    assert.equal(embed.origin, 'https://www.youtube.com');
    assert.equal(embed.pathname, `/embed/${buttons[index].dataset.video}`);
    assert.equal(embed.search, '');
    assert.equal(player.title, buttons[index].dataset.title);
    assert.equal(elements['#video-status'].textContent, `Video ${index + 1} of 8`);
    assert.equal(buttons.filter(button => button.attributes['aria-pressed'] === 'true').length, 1);
    assert.equal(buttons[index].attributes['aria-pressed'], 'true');
  }
  elements['#previous-video'].events.click();
  expectVideo(7);
  elements['#next-video'].events.click();
  expectVideo(0);
  buttons.forEach((button, index) => { button.events.click(); expectVideo(index); });
  let prevented = false;
  elements['.slider'].events.keydown({ key: 'ArrowRight', preventDefault() { prevented = true; } });
  assert.ok(prevented);
  expectVideo(0);
  elements['.slider'].events.keydown({ key: 'ArrowLeft', preventDefault() {} });
  expectVideo(7);
  elements['.slider'].events.keydown({ key: 'Tab', preventDefault() { assert.fail('Tab must keep native behavior'); } });
  expectVideo(7);
});
