import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatBookmark,
  normalizeUrl,
  parseStoredBookmarks,
  slugFromBytes,
} from '../src/lib/bookmarks.ts';

test('a URL with and without https normalizes to the same saved value', () => {
  assert.equal(
    normalizeUrl('https://www.example.com'),
    normalizeUrl('www.example.com'),
  );
  assert.equal(normalizeUrl('www.example.com'), 'https://www.example.com/');
});

test('invalid schemes are rejected instead of becoming bookmark links', () => {
  assert.throws(() => normalizeUrl('javascript:alert(1)'), /Only HTTP and HTTPS/);
  assert.throws(() => normalizeUrl('ftp://example.com'), /Only HTTP and HTTPS/);
});

test('empty, corrupted, legacy, and non-array storage recovers as an empty list', () => {
  const unsupportedValues = [
    null,
    '',
    '   ',
    '{corrupted',
    JSON.stringify(['https://example.com']),
    JSON.stringify([{ url: 'https://example.com' }]),
    JSON.stringify({ url: 'https://example.com', slug: 'mona-7fk2' }),
  ];

  for (const value of unsupportedValues) {
    assert.deepEqual(parseStoredBookmarks(value), []);
  }
});

test('malformed entries are dropped while valid stored entries are normalized', () => {
  assert.deepEqual(
    parseStoredBookmarks(JSON.stringify([
      { url: 'www.example.com', slug: 'mona-7fk2' },
      { url: 'javascript:alert(1)', slug: 'mona-bad1' },
      { url: 'https://example.com', slug: 'invalid' },
    ])),
    [{ url: 'https://www.example.com/', slug: 'mona-7fk2' }],
  );
});

test('saved bookmarks use the exact visible separator', () => {
  assert.equal(
    formatBookmark({ url: 'https://www.example.com/', slug: 'mona-7fk2' }),
    'https://www.example.com/ :: mona-7fk2',
  );
});

test('slug generation uses four base62 characters with the mona prefix', () => {
  assert.equal(slugFromBytes(new Uint8Array([7, 15, 20, 2])), 'mona-7fk2');
});
