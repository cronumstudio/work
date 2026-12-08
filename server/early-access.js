/**
 * The early access as cronumstudio.com tells it: GET /api/early-access, public and open to that
 * site, which takes from here the date in its beta banner and whether to show it at all. One
 * place to change it: EARLY_ACCESS_UNTIL (and EARLY_ACCESS_PLAN) in Work's variables, the same
 * ones that give everyone the plan (suite-core config.js), so the site and the plans move together.
 *
 *   { active: true, plan: 'pro', until: '2026-11-17T00:00:00.000Z', last_day: '2026-11-16', founder_last_day: null }
 *
 * `until` is the first day after the early access, at 00:00 UTC, as the variable says;
 * `last_day` the last one in it, the date Settings › Plan shows (suite-core web/plan.js lastDay).
 * Without EARLY_ACCESS_PLAN, or once that day has come, `active` is false and there is no banner.
 * `founder_last_day`, the launch offer's banner: from the end of the early access until
 * FOUNDER_JOIN_UNTIL, the last day an account made still gets the founder's price; null otherwise.
 */
import { sendJson } from './suite/http.js';

/** The day before a moment of the variables', which name the first day without. */
const dayBefore = (at) => new Date(at - 1).toISOString().slice(0, 10);

/** The early access from Work's variables (a date suite-core's config has already checked). */
export function earlyAccessOf(env = process.env, now = Date.now()) {
  const until = Date.parse(env.EARLY_ACCESS_UNTIL || '');
  if (!env.EARLY_ACCESS_PLAN || Number.isNaN(until)) return { active: false, plan: null, until: null, last_day: null, founder_last_day: null };
  const joinUntil = Date.parse(env.FOUNDER_JOIN_UNTIL || '');
  return {
    active: now < until,
    plan: env.EARLY_ACCESS_PLAN,
    until: new Date(until).toISOString(),
    last_day: dayBefore(until),
    founder_last_day: now >= until && now < joinUntil ? dayBefore(joinUntil) : null,
  };
}

/** GET /api/early-access on the host's router: what earlyAccessOf says now. */
export function registerEarlyAccess({ api, env = process.env }) {
  api.get('/api/early-access', (ctx) => sendJson(ctx.res, 200, earlyAccessOf(env), {
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'public, max-age=300',
  }));
}
