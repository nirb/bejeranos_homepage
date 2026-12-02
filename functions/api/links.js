// GET /api/links - returns the protected links only for a valid session.
// The links themselves live in the LINKS_JSON Pages secret, not in this repo.
import { hasValidSession, json } from './_shared.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!(await hasValidSession(request, env))) {
    return json({ ok: false }, 401);
  }
  let links = [];
  try {
    links = JSON.parse(env.LINKS_JSON || '[]');
  } catch (e) {
    return json({ ok: false, error: 'not_configured' }, 503);
  }
  return json(links);
}
