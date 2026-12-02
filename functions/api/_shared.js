// Shared helpers for the homepage "More" gate.
// The page's static HTML contains neither the protected links nor any password
// material; everything sensitive lives in Pages secrets and is checked here.

// Day-of-week digit exactly like the old client-side logic
// (Sunday = 1, Monday = 2, ..., Saturday = 7), but anchored to Israel time.
export function israelDayDigit(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now);
  const y = +parts.find((p) => p.type === 'year').value;
  const m = +parts.find((p) => p.type === 'month').value;
  const d = +parts.find((p) => p.type === 'day').value;
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 1;
}

// Full expected password: base secret + today's Israel day digit.
export function expectedPassword(env) {
  return (env.MORE_PASSWORD || '') + String(israelDayDigit());
}

export async function hmacHex(secret, msg) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Constant-time-ish string compare via equal-length SHA-256 digests.
export async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b))
  ]);
  const xa = new Uint8Array(ha);
  const xb = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < xa.length; i++) diff |= xa[i] ^ xb[i];
  return diff === 0;
}

export const SESSION_COOKIE = 'more_session';
export const SESSION_MAX_AGE = 7 * 24 * 3600; // seconds

export async function sessionCookieValue(env) {
  const exp = Date.now() + SESSION_MAX_AGE * 1000;
  const sig = await hmacHex(env.SESSION_SECRET, 'more:' + exp);
  return exp + '.' + sig;
}

export async function hasValidSession(request, env) {
  if (!env.SESSION_SECRET) return false;
  const header = request.headers.get('cookie') || '';
  const match = header.match(new RegExp('(?:^|;\\s*)' + SESSION_COOKIE + '=([^;]+)'));
  if (!match) return false;
  const [expStr, sig] = match[1].split('.');
  const exp = Number(expStr);
  if (!exp || !sig || exp < Date.now()) return false;
  const expectedSig = await hmacHex(env.SESSION_SECRET, 'more:' + exp);
  return safeEqual(sig, expectedSig);
}

export function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...extraHeaders }
  });
}
