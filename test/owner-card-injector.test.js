'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { startOwnerCard } = require('..');

const fallback = {
  brand: { name: '切版職人', home: 'https://jeffrey0117.github.io/' },
  owner: { name: '切版職人', links: [{ label: 'Fallback 連結', url: 'https://example.com/' }] },
};
const fresh = {
  brand: { name: '切版職人', home: 'https://jeffrey0117.github.io/' },
  owner: { name: '切版職人', links: [{ label: '新的連結', url: 'https://example.org/' }] },
};
const respond = (body) => async () => ({ ok: true, status: 200, json: async () => body });
const settle = () => new Promise((r) => setImmediate(r));

test('fills the placeholder with the built-in card right away, then the fetched one', async () => {
  const card = startOwnerCard({ url: 'https://x/brand.json', fallback, fetchImpl: respond(fresh) });
  try {
    const page = '<footer><!--owner-card--></footer>';
    const first = card.inject(page);
    assert.match(first, /Fallback 連結|新的連結/);
    await settle();
    assert.match(card.inject(page), /新的連結/);
    assert.doesNotMatch(card.inject(page), /<!--owner-card-->/);
    assert.match(card.inject(page), /<style>[^<]*\.bfk-owner\{/);
  } finally {
    card.stop();
  }
});

test('extra css is appended after the kit css', async () => {
  const card = startOwnerCard({ url: 'https://x/brand.json', fallback, fetchImpl: respond(fresh), css: '.x .bfk-owner{--bfk-fg:red}' });
  try {
    await settle();
    assert.match(card.html(), /\.x \.bfk-owner\{--bfk-fg:red\}<\/style>/);
  } finally {
    card.stop();
  }
});

test('a page without the placeholder is returned unchanged', () => {
  const card = startOwnerCard({ url: 'https://x/brand.json', fallback, fetchImpl: respond(fresh) });
  try {
    assert.equal(card.inject('<p>hi</p>'), '<p>hi</p>');
  } finally {
    card.stop();
  }
});

test('the list never arrives → built-in card, no throw', async () => {
  const card = startOwnerCard({
    url: 'https://x/brand.json',
    fallback,
    fetchImpl: async () => { throw new Error('down'); },
  });
  try {
    await settle();
    assert.match(card.inject('<!--owner-card-->'), /Fallback 連結/);
  } finally {
    card.stop();
  }
});

test('a link to the current site is left out', async () => {
  const card = startOwnerCard({ url: 'https://x/brand.json', fallback, fetchImpl: respond(fresh), currentUrl: 'https://example.org/' });
  try {
    await settle();
    assert.doesNotMatch(card.html(), /example\.org/);
  } finally {
    card.stop();
  }
});
