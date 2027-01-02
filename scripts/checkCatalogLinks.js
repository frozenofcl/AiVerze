import { setTimeout as wait } from 'node:timers/promises';

export async function checkCatalogLinks(entries, request = fetch) {
  const urls = new Map();
  for (const entry of entries) {
    for (const url of [entry.url, ...(entry.citations || []).map(c => c.url)]) {
      if (url && !urls.has(url)) urls.set(url, entry.name);
    }
  }

  // Share a cooldown across workers when a host asks us to slow down.
  const cooldowns = new Map();
  async function check(url) {
    if (!/^https?:\/\//i.test(url) || !URL.canParse(url)) return 'Invalid URL';
    const host = new URL(url).hostname;
    for (let attempt = 0; attempt < 2; attempt++) {
      const delay = (cooldowns.get(host) || 0) - Date.now();
      if (delay > 0) await wait(delay);
      try {
        const response = await request(url, {
          method: 'GET',
          signal: AbortSignal.timeout(20000),
          headers: { 'User-Agent': 'AiVerse-LinkChecker/1.0' },
        });
        await response.body?.cancel();
        // An accepted request can still be an empty verification challenge.
        if (response.ok && response.status !== 202) return null;
        if (response.status === 429 && !attempt) {
          const seconds = Number(response.headers.get('retry-after'));
          if (seconds > 0 && seconds <= 310) {
            cooldowns.set(host, Date.now() + seconds * 1000 + 1000);
            continue;
          }
        }
        if (response.status < 500 || attempt) return response.status;
      } catch (error) {
        if (attempt) return error.name === 'TimeoutError' ? 'Timeout' : 'Network Error';
      }
    }
  }

  const queue = urls.entries();
  const issues = [];
  async function worker() {
    for (const [url, name] of queue) {
      const status = await check(url);
      if (status !== null) issues.push({ name, url, status });
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker));
  issues.sort((a, b) => a.url.localeCompare(b.url));
  return {
    timestamp: new Date().toISOString(),
    checked: urls.size,
    healthy: urls.size - issues.length,
    broken: issues.length,
    issues,
  };
}
