import { decrypt } from './crypto.js';

const ATPROTO_BASE = 'https://bsky.social/xrpc';

export async function deleteBlueskyPost(uri, env) {
  const row = await env.DB.prepare(
    'SELECT encrypted_payload FROM social_tokens WHERE platform = ?'
  ).bind('bluesky').first();

  if (!row) throw new Error('Bluesky not configured');

  const creds = JSON.parse(await decrypt(row.encrypted_payload, env));
  const sessionRes = await fetch(`${ATPROTO_BASE}/com.atproto.server.createSession`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: creds.identifier, password: creds.appPassword })
  });

  if (!sessionRes.ok) throw new Error('Bluesky auth failed');
  const session = await sessionRes.json();

  const rkey = uri.split('/').pop();
  const res = await fetch(`${ATPROTO_BASE}/com.atproto.repo.deleteRecord`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.accessJwt}`
    },
    body: JSON.stringify({
      repo: session.did,
      collection: 'app.bsky.feed.post',
      rkey
    })
  });

  if (!res.ok) throw new Error(`Bluesky delete failed: ${res.status}`);
  return true;
}

export async function deleteFromSocialPlatform(platform, postId, env) {
  if (platform === 'twitter') return deleteTwitterPost(postId, env);
  if (platform === 'bluesky') return deleteBlueskyPost(postId, env);
  throw new Error(`Unknown platform: ${platform}`);
}

export async function deleteTwitterPost(postId, env) {
  const url = `https://api.twitter.com/2/tweets/${postId}`;
  const auth = await (await import('./twitter.js')).buildOAuth1Header('DELETE', url, env);

  const res = await fetch(url, {
    method: 'DELETE',
    headers: { 'Authorization': auth }
  });

  if (!res.ok) throw new Error(`Twitter delete failed: ${res.status}`);
  return true;
}
