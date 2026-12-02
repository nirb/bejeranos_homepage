// POST /api/unlock  { "password": "<base + today's Israel day digit>" }
// Verifies the password server-side and sets an HttpOnly session cookie.
import { expectedPassword, safeEqual, sessionCookieValue, SESSION_COOKIE, SESSION_MAX_AGE, json } from './_shared.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.MORE_PASSWORD || !env.SESSION_SECRET) {
    return json({ ok: false, error: 'not_configured' }, 503);
  }
  let entered = '';
  try {
    const body = await request.json();
    entered = String(body.password || '').trim();
  } catch (e) {
    return json({ ok: false }, 400);
  }
  if (!entered || !(await safeEqual(entered, expectedPassword(env)))) {
    return json({ ok: false }, 401);
  }
  const value = await sessionCookieValue(env);
  return json({ ok: true }, 200, {
    'set-cookie': `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_MAX_AGE}`
  });
}
