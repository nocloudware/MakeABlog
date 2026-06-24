import { RateLimitError } from './utils.js';
import { decrypt } from './crypto.js';

function percentEncode(str) {
  return encodeURIComponent(str)
    .replace(/!/g, '%21')
    .replace(/\*/g, '%2A')
    .replace(/'/g, '%27')
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29');
}

function createSignatureBase(method, url, params) {
  const sorted = Object.keys(params).sort().map(k => `${percentEncode(k)}=${percentEncode(params[k])}`).join('&');
  return `${method.toUpperCase()}&${percentEncode(url)}&${percentEncode(sorted)}`;
}

async function hmacSha1(key, message) {
  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    'raw', encoder.encode(key),
    { name: 'HMAC', hash: 'SHA-1' },
    false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(message));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

export async function buildOAuth1Header(method, url, env) {
  const row = await env.DB.prepare(
    'SELECT encrypted_payload FROM social_tokens WHERE platform = ?'
  ).bind('twitter').first();

  if (!row) throw new Error('Twitter not configured');

  const creds = JSON.parse(await decrypt(row.encrypted_payload, env));
  const { api_key, api_secret, access_token, access_secret } = creds;

  const oauth = {
    oauth_consumer_key: api_key,
    oauth_nonce: crypto.randomUUID().replace(/-/g, ''),
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
    oauth_token: access_token,
    oauth_version: '1.0'
  };

  const base = createSignatureBase(method, url, oauth);
  const signingKey = `${percentEncode(api_secret)}&${percentEncode(access_secret)}`;
  oauth.oauth_signature = await hmacSha1(signingKey, base);

  const header = 'OAuth ' + Object.entries(oauth)
    .map(([k, v]) => `${percentEncode(k)}="${percentEncode(v)}"`)
    .join(', ');

  return header;
}

export async function publishToTwitter(text, env) {
  const url = 'https://api.twitter.com/2/tweets';
  const auth = await buildOAuth1Header('POST', url, env);

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': auth,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ text: text.slice(0, 280) })
  });

  if (res.status === 429) {
    throw new RateLimitError('Twitter', 3 * 60 * 60 * 1000);
  }

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Twitter post failed: ${res.status} ${body}`);
  }

  const { data } = await res.json();
  return { platform: 'twitter', id: data.id };
}
