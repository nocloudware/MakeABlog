import { encrypt, decrypt } from '../lib/crypto.js';
import { jsonResponse, errorResponse } from '../lib/utils.js';

export async function handleSocialConnect(request, env) {
  const body = await request.json();
  const { platform, credentials } = body;

  if (!platform || !credentials) return errorResponse('Platform and credentials required');

  const validPlatforms = ['bluesky', 'twitter'];
  if (!validPlatforms.includes(platform)) return errorResponse('Invalid platform');

  const payload = JSON.stringify(credentials);
  const encrypted = await encrypt(payload, env);

  await env.DB.prepare(
    'INSERT OR REPLACE INTO social_tokens (platform, handle, encrypted_payload, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)'
  ).bind(platform, credentials.identifier || credentials.handle || '', encrypted).run();

  return jsonResponse({ connected: true, platform });
}

export async function handleSocialStatus(request, env) {
  const { results } = await env.DB.prepare('SELECT platform, handle, created_at FROM social_tokens').all();
  const status = {};
  for (const row of results) {
    status[row.platform] = { connected: true, handle: row.handle, since: row.created_at };
  }
  return jsonResponse({ status });
}

export async function handleSocialDisconnect(request, env, platform) {
  await env.DB.prepare('DELETE FROM social_tokens WHERE platform = ?').bind(platform).run();
  return jsonResponse({ disconnected: true, platform });
}
