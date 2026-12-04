'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createBrandSource } = require('..');

const good = {
  brand: { name: '切版職人', home: 'https://jeffrey0117.github.io/' },
  tools: [{ name: 'Pipee', url: 'https://pipee.tw/' }],
  owner: { name: '切版職人', links: [] },
};

function fakeFetch(responses) {
  const calls = [];
  const fn = async (url) => {
    calls.push(url);
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return { ok: next.ok !== false, status: next.status || 200, json: async () => next.body };
  };
  fn.calls = calls;
  return fn;
}

test('fetches once and serves from cache inside the TTL', async () => {
  let now = 0;
  const fetchImpl = fakeFetch([{ body: good }]);
  const src = createBrandSource('https://x/brand.json', { fetchImpl, ttlMs: 1000, now: () => now });
  assert.deepEqual(await src.get(), good);
  now = 500;
  assert.deepEqual(await src.get(), good);
  assert.equal(fetchImpl.calls.length, 1);
});

test('after the TTL it refreshes', async () => {
  let now = 0;
  const changed = { ...good, tools: [] };
  const fetchImpl = fakeFetch([{ body: good }, { body: changed }]);
  const src = createBrandSource('https://x/brand.json', { fetchImpl, ttlMs: 1000, now: () => now });
  await src.get();
  now = 2000;
  assert.deepEqual(await src.get(), changed);
});

test('a failed refresh keeps the last good list, never throws', async () => {
  let now = 0;
  const fetchImpl = fakeFetch([{ body: good }, new Error('network down'), { ok: false, status: 500, body: {} }]);
  const src = createBrandSource('https://x/brand.json', { fetchImpl, ttlMs: 1000, now: () => now });
  await src.get();
  now = 2000;
  assert.deepEqual(await src.get(), good);
  now = 4000;
  assert.deepEqual(await src.get(), good);
});

test('nothing fetched yet and it fails → the fallback', async () => {
  const fallback = { ...good, tools: [{ name: 'Fallback', url: 'https://example.com/'}] };
  const src = createBrandSource('https://x/brand.json', { fetchImpl: fakeFetch([new Error('down')]), fallback });
  assert.deepEqual(await src.get(), fallback);
});

test('a malformed list is rejected like a failure', async () => {
  const src = createBrandSource('https://x/brand.json', {
    fetchImpl: fakeFetch([{ body: { tools: 'nope' } }]),
    fallback: good,
  });
  assert.deepEqual(await src.get(), good);
});

test('the URL must be http(s)', () => {
  assert.throws(() => createBrandSource('file:///etc/passwd'), /http/);
});
