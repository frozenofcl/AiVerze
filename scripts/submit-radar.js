// No dependencies or feed requests in this job. Accept only a bounded pending batch.
import { readFileSync, statSync } from 'node:fs';

const file = process.argv[2];
if (statSync(file).size > 128000) throw Error('Oversized radar batch');
const rows = JSON.parse(readFileSync(file, 'utf8'));
if (!Array.isArray(rows) || rows.length > 4) throw Error('Unexpected radar batch');
const payload = rows.map(row => {
  const fields = {};
  for (const key of ['name','type','task','summary','org','license','size','architecture','usage','benchmarks','limitations','url']) {
    fields[key] = typeof row[key] === 'string' ? row[key].slice(0, 4000) : null;
  }
  if (!fields.name || !fields.summary || !fields.task || !fields.type) throw Error('Missing fields');
  if (fields.url && !['http:', 'https:'].includes(new URL(fields.url).protocol)) throw Error('Invalid URL');
  const citations = Array.isArray(row.citations) ? row.citations.slice(0, 10)
    .filter(c => typeof c?.text === 'string' && typeof c.url === 'string' && /^https?:\/\//i.test(c.url))
    .map(({ text, url }) => ({ text, url })) : [];
  return { ...fields, citations, year: Number.isInteger(row.year) ? row.year : null,
    approved: false, popular: false, submitted_by: 'daily-pulse-bot' };
});
if (payload.length) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const baseUrl = process.env.VITE_SUPABASE_URL?.trim();
  const missing = [
    !baseUrl && 'VITE_SUPABASE_URL',
    !key && 'SUPABASE_SERVICE_ROLE_KEY',
  ].filter(Boolean);
  if (missing.length) {
    throw Error(`Missing database configuration: ${missing.join(', ')}. Configure GitHub Actions secrets or variables as documented in docs/security-rollout.md.`);
  }
  let url;
  try {
    url = new URL('/rest/v1/entries?on_conflict=name', baseUrl);
  } catch {
    throw Error('Invalid VITE_SUPABASE_URL: expected an absolute HTTPS Supabase project URL');
  }
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw Error('Invalid VITE_SUPABASE_URL: expected an HTTPS project URL without embedded credentials');
  }
  const result = await fetch(url, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json',
      Prefer: 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify(payload),
  });
  if (!result.ok) throw Error('Database rejected batch: ' + result.status);
}
