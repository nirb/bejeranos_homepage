// POST /api/lock - ends the session by expiring the cookie.
import { SESSION_COOKIE, json } from './_shared.js';

export async function onRequestPost() {
  return json({ ok: true }, 200, {
    'set-cookie': `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`
  });
}
