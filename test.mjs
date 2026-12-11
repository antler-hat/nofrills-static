import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');

test('page has local assets, valid anchors, all eight videos, and no Webflow runtime', () => {
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
  for (const [, anchor] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(anchor), anchor);
  for (const [, asset] of html.matchAll(/(?:src|href)="((?:assets\/|styles\.|script\.)[^"]+)"/g)) {
    assert.ok(existsSync(new URL(asset, import.meta.url)), asset);
  }
  const videos = [...html.matchAll(/data-video="([^"]+)"/g)].map(match => match[1]);
  assert.equal(videos.length, 8);
  assert.equal(new Set(videos).size, 8);
  assert.doesNotMatch(html, /webflow|jquery|website-files/i);
  assert.match(html, /<noscript>/);
  const firstEmbed = html.match(/id="video-player" src="([^"]+)"/)[1];
  assert.equal(firstEmbed, html.match(/data-embed="([^"]+)"/)[1]);
});

test('carousel wraps, selects every video, updates accessibility, and ignores unrelated keys', () => {
  function element() {
    return { attributes: {}, events: {}, hidden: true,
      setAttribute(key, value) { this.attributes[key] = value; },
      addEventListener(key, callback) { this.events[key] = callback; } };
  }
  const buttons = [...html.matchAll(/data-video="([^"]+)" data-title="([^"]+)" data-embed="([^"]+)"/g)]
    .map(([, video, title, embed]) => Object.assign(element(), { dataset: { video, title, embed: embed.replaceAll('&amp;', '&') } }));
  buttons[0].setAttribute('aria-pressed', 'true');
  const elements = Object.fromEntries(['.slider', '#video-player', '#video-status', '#previous-video', '#next-video', '.video-controls'].map(key => [key, element()]));
  runInNewContext(readFileSync(new URL('./script.js', import.meta.url), 'utf8'), {
    document: { querySelector: selector => elements[selector], querySelectorAll: () => buttons }
  });
  assert.equal(elements['.video-controls'].hidden, false);
  const player = elements['#video-player'];
  function expectVideo(index) {
    assert.equal(player.src, buttons[index].dataset.embed);
    const embed = new URL(player.src);
    assert.equal(embed.origin, 'https://cdn.embedly.com');
    assert.equal(embed.pathname, '/widgets/media.html');
    assert.equal(new URL(embed.searchParams.get('src')).pathname, `/embed/${buttons[index].dataset.video}`);
    assert.equal(new URL(embed.searchParams.get('url')).searchParams.get('v'), buttons[index].dataset.video);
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
