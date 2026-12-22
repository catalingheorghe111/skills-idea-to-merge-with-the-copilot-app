export interface Bookmark {
  url: string;
  slug: string;
}

const slugPattern = /^mona-[0-9A-Za-z]{4}$/;
const base62Alphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function normalizeUrl(input: string): string {
  const value = input.trim();
  if (!value) {
    throw new TypeError('Enter a URL to bookmark.');
  }

  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(value);
  const isHostAndPort = /^[a-z][a-z\d+.-]*:\d+(?:[/?#]|$)/i.test(value);
  const candidate = value.startsWith('//')
    ? `https:${value}`
    : hasScheme && !isHostAndPort
      ? value
      : `https://${value}`;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw new TypeError('Enter a valid HTTP(S) URL.');
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new TypeError('Only HTTP and HTTPS URLs are supported.');
  }

  return url.href;
}

export function parseStoredBookmarks(rawValue: string | null): Bookmark[] {
  if (typeof rawValue !== 'string' || rawValue.trim() === '') {
    return [];
  }

  let stored: unknown;
  try {
    stored = JSON.parse(rawValue);
  } catch {
    return [];
  }

  if (!Array.isArray(stored)) {
    return [];
  }

  const bookmarks: Bookmark[] = [];
  const entries: unknown[] = stored;
  for (const entry of entries) {
    if (
      typeof entry !== 'object'
      || entry === null
      || Array.isArray(entry)
    ) {
      continue;
    }

    const record = entry as Record<string, unknown>;
    if (
      typeof record.url !== 'string'
      || typeof record.slug !== 'string'
      || !slugPattern.test(record.slug)
    ) {
      continue;
    }

    try {
      bookmarks.push({ url: normalizeUrl(record.url), slug: record.slug });
    } catch {
      continue;
    }
  }

  return bookmarks;
}

export function formatBookmark(bookmark: Bookmark): string {
  return `${bookmark.url} :: ${bookmark.slug}`;
}

export function slugFromBytes(bytes: Uint8Array): string {
  if (bytes.length < 4) {
    throw new TypeError('At least four random bytes are required.');
  }

  let slug = '';
  for (let index = 0; index < 4; index += 1) {
    slug += base62Alphabet[bytes[index] % base62Alphabet.length];
  }
  return `mona-${slug}`;
}
