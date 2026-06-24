import { decrypt } from './crypto.js';

const ATPROTO_BASE = 'https://bsky.social/xrpc';

async function getBlueskySession(env) {
  const row = await env.DB.prepare(
    'SELECT encrypted_payload FROM social_tokens WHERE platform = ?'
  ).bind('bluesky').first();

  if (!row) return null;

  const creds = JSON.parse(await decrypt(row.encrypted_payload, env));
  const res = await fetch(`${ATPROTO_BASE}/com.atproto.server.createSession`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: creds.identifier, password: creds.appPassword })
  });

  if (!res.ok) return null;
  return res.json();
}

export async function createPublicationRecord(blogUrl, blogName, description, session) {
  const record = {
    $type: 'site.standard.publication',
    url: blogUrl,
    name: blogName,
    description: description,
    preferences: { showInDiscover: true }
  };

  const res = await fetch(`${ATPROTO_BASE}/com.atproto.repo.createRecord`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.accessJwt}`
    },
    body: JSON.stringify({
      repo: session.did,
      collection: 'site.standard.publication',
      record
    })
  });

  if (!res.ok) throw new Error(`AT Protocol publication failed: ${res.status}`);
  const { uri } = await res.json();
  return uri;
}

export async function createDocumentRecord(article, pubUri, session, env) {
  const record = {
    $type: 'site.standard.document',
    site: pubUri,
    path: `/post/${article.slug}`,
    title: article.title,
    description: article.excerpt,
    textContent: article.bodyPlain || '',
    tags: article.tags || [],
    publishedAt: new Date().toISOString()
  };

  const res = await fetch(`${ATPROTO_BASE}/com.atproto.repo.createRecord`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.accessJwt}`
    },
    body: JSON.stringify({
      repo: session.did,
      collection: 'site.standard.document',
      record
    })
  });

  if (!res.ok) throw new Error(`AT Protocol document failed: ${res.status}`);
  const { uri } = await res.json();

  await env.DB.prepare(
    'UPDATE post_versions SET atproto_uri = ? WHERE slug = ? AND version = ?'
  ).bind(uri, article.slug, article.version).run();

  return uri;
}

export async function getPublicationUri(env) {
  const row = await env.DB.prepare(
    "SELECT value FROM settings WHERE key = 'atproto_publication_uri'"
  ).first();
  return row?.value || null;
}
