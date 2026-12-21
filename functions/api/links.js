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
    if (!Array.isArray(links)) throw new TypeError('Expected a link list');
  } catch (e) {
    return json({ ok: false, error: 'not_configured' }, 503);
  }
  // Keep only Tasks and Travel, even if older configuration still includes recipes.
  return json(links.filter((link) => {
    const label = typeof link?.label === 'string' ? link.label.trim() : '';
    return label === 'משימות' || label === 'Travel';
  }));
}
