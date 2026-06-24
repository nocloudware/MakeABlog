import { decrypt } from './crypto.js';

const ATPROTO_BASE = 'https://bsky.social/xrpc';

export async function createBlueskySession(identifier, appPassword) {
  const res = await fetch(`${ATPROTO_BASE}/com.atproto.server.createSession`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password: appPassword })
  });
  if (!res.ok) throw new Error(`Bluesky auth failed: ${res.status}`);
  return res.json();
}

export async function publishToBluesky(post, env) {
  const row = await env.DB.prepare(
    'SELECT encrypted_payload FROM social_tokens WHERE platform = ?'
  ).bind('bluesky').first();

  if (!row) throw new Error('Bluesky not configured');

  const creds = JSON.parse(await decrypt(row.encrypted_payload, env));
  const session = await createBlueskySession(creds.identifier, creds.appPassword);

  const record = {
    $type: 'app.bsky.feed.post',
    text: (post.message || post.title).slice(0, 300),
    createdAt: new Date().toISOString(),
    langs: [env.BLOG_LANG || 'es'],
    embed: post.articleUrl ? {
      $type: 'app.bsky.embed.external',
      external: {
        uri: post.articleUrl,
        title: post.title,
        description: post.excerpt || ''
      }
    } : undefined
  };

  const res = await fetch(`${ATPROTO_BASE}/com.atproto.repo.createRecord`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.accessJwt}`
    },
    body: JSON.stringify({
      repo: session.did,
      collection: 'app.bsky.feed.post',
      record
    })
  });

  if (res.status === 429) {
    const retryAfter = parseInt(res.headers.get('Retry-After') || '5000');
    throw new (await import('./utils.js')).RateLimitError('Bluesky', retryAfter);
  }

  if (!res.ok) throw new Error(`Bluesky post failed: ${res.status}`);
  const { uri } = await res.json();
  return { platform: 'bluesky', id: uri };
}
