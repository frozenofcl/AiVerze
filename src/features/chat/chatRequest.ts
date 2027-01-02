import { supabase } from '../../shared/lib/supabase';
import { loadTurnstileScript, TURNSTILE_SITE_KEY } from '../../shared/lib/turnstile';

// Concurrent comparisons each need their own single-use challenge.
let queue = Promise.resolve();
async function challenge(signal?: AbortSignal | null) {
  await loadTurnstileScript();
  signal?.throwIfAborted();
  const api = window.turnstile;
  if (!api) throw new Error('Verification unavailable.');
  const container = document.createElement('div');
  container.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:2147483647';
  document.body.append(container);
  let id: string | undefined;
  let timer: number | undefined;
  let abort: () => void = () => {};
  try {
    return await new Promise<string>((resolve, reject) => {
      abort = () => reject(new Error('Verification failed. Please retry.'));
      signal?.addEventListener('abort', abort, { once: true });
      timer = window.setTimeout(abort, 120000);
      id = api.render(container, {
        sitekey: TURNSTILE_SITE_KEY, action: 'chat', callback: resolve,
        'error-callback': abort, 'expired-callback': abort,
      });
    });
  } finally {
    signal?.removeEventListener('abort', abort);
    clearTimeout(timer);
    if (id) api.remove(id);
    container.remove();
  }
}

export async function chatRequest(init: RequestInit & { body: string }) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session || session.user.is_anonymous) throw new Error('Sign in to use chat.');
  const pending = queue.then(() => challenge(init.signal));
  queue = pending.then(() => {}, () => {});
  const headers = new Headers(init.headers);
  headers.set('Authorization', 'Bearer ' + session.access_token);
  return fetch('/api/chat', {
    ...init, headers,
    body: JSON.stringify({ ...JSON.parse(init.body), turnstileToken: await pending }),
  });
}
