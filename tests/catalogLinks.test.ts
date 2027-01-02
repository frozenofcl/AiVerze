import { describe, expect, it, vi } from 'vitest';
import { checkCatalogLinks } from '../scripts/checkCatalogLinks.js';

describe('catalog link health', () => {
  it('checks every distinct destination including citations beyond the first 25 entries', async () => {
    const entries = Array.from({ length: 30 }, (_, i) => ({
      name: 'Entry ' + i,
      url: 'https://example.org/' + i,
      citations: [{ url: 'https://example.org/paper' }],
    }));
    const request = vi.fn(async (url: string) => new Response(null, {
      status: url.endsWith('/paper') ? 404 : 200,
    }));
    const report = await checkCatalogLinks(entries, request);
    expect(request).toHaveBeenCalledTimes(31);
    expect(report).toMatchObject({
      checked: 31, healthy: 30, broken: 1,
      issues: [{ name: 'Entry 0', url: 'https://example.org/paper', status: 404 }],
    });
  });

  it('retries transient errors without counting blocked pages as successful', async () => {
    const request = vi.fn()
      .mockRejectedValueOnce(new Error('connection failed'))
      .mockResolvedValueOnce(new Response(null, { status: 403 }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    const result = await checkCatalogLinks([
      { name: 'Retry', url: 'https://example.org/a' },
      { name: 'Blocked', url: 'https://example.org/b' },
      { name: 'Invalid', url: 'not a URL' },
    ], request);
    expect(result).toMatchObject({ checked: 3, healthy: 1, broken: 2 });
    expect(result.issues.map(issue => issue.status)).toEqual([403, 'Invalid URL']);
  });
});
