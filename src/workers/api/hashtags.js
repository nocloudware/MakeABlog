import { jsonResponse, errorResponse } from '../lib/utils.js';

export async function handleGetHashtags(request, env) {
  const { results } = await env.DB.prepare('SELECT * FROM hashtag_templates ORDER BY day_of_week, platform').all();
  return jsonResponse({ templates: results });
}

export async function handleUpdateHashtags(request, env, day) {
  const body = await request.json();
  const { platform, hashtags } = body;

  if (!platform || !hashtags) return errorResponse('Platform and hashtags required');

  await env.DB.prepare(
    'INSERT OR REPLACE INTO hashtag_templates (day_of_week, platform, hashtags) VALUES (?, ?, ?)'
  ).bind(parseInt(day), platform, hashtags).run();

  return jsonResponse({ updated: true, day: parseInt(day), platform });
}
