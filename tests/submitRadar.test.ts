import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const directory = mkdtempSync(join(tmpdir(), 'aiverze-radar-'));
const batch = join(directory, 'queue.json');
const emptyBatch = join(directory, 'empty.json');
writeFileSync(batch, JSON.stringify([{ name: 'Test entry', summary: 'Test summary', task: 'Test task', type: 'Model' }]));
writeFileSync(emptyBatch, '[]');

afterAll(() => {
  unlinkSync(batch);
  unlinkSync(emptyBatch);
  rmdirSync(directory);
});

function submit(url = '', key = '', file = batch, mockFetch = false) {
  const mock = `globalThis.fetch = async (url, options) => {
    if (url.href !== 'https://example.supabase.co/rest/v1/entries?on_conflict=name') throw Error('Unexpected URL');
    if (options.headers.apikey !== 'fake-key' || options.headers.Authorization !== 'Bearer fake-key') throw Error('Unexpected credentials');
    if (JSON.parse(options.body)[0].approved !== false) throw Error('Unexpected approval status');
    return new Response(null, { status: 201 });
  };`;
  // Block any real network access, even when configuration is accidentally valid.
  const prelude = mockFetch ? mock : `globalThis.fetch = async () => { throw Error('Unexpected network request'); };`;
  return spawnSync(process.execPath, [
    '--import', `data:text/javascript,${encodeURIComponent(prelude)}`,
    'scripts/submit-radar.js', file,
  ], {
    encoding: 'utf8',
    env: { ...process.env, VITE_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key },
  });
}

describe('Radar submission configuration', () => {
  it('identifies both missing GitHub Actions settings', () => {
    const result = submit();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Missing database configuration: VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
  });

  it('identifies a missing service role key', () => {
    const result = submit('https://example.supabase.co');
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Missing database configuration: SUPABASE_SERVICE_ROLE_KEY');
  });

  it.each(['not-a-url', 'http://example.supabase.co', 'https://user:password@example.supabase.co'])(
    'rejects invalid or insecure project URL: %s', url => {
      const result = submit(url, 'fake-key');
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('Invalid VITE_SUPABASE_URL');
      expect(result.stderr).not.toContain('fake-key');
    },
  );

  it('allows an empty batch without database credentials', () => {
    expect(submit('', '', emptyBatch).status).toBe(0);
  });

  it('submits pending entries with valid configuration', () => {
    expect(submit('https://example.supabase.co', 'fake-key', batch, true).status).toBe(0);
  });
});
