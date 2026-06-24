export function slugify(text) {
  return text
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

export function truncate(str, max) {
  if (!str || str.length <= max) return str;
  return str.slice(0, max - 3) + '...';
}

export function estimateReadingTime(text) {
  const words = text.trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

export function errorResponse(message, status = 400) {
  return jsonResponse({ error: message }, status);
}

export class RateLimitError extends Error {
  constructor(platform, retryAfter) {
    super(`Rate limited by ${platform}`);
    this.platform = platform;
    this.retryAfter = retryAfter;
  }
}

export async function verifySession(request, env) {
  const cookie = request.headers.get('Cookie') || '';
  const match = cookie.match(/(?:^|;\s*)makeablog_session=([^;]+)/);
  if (!match) return false;
  try {
    const { decrypt } = await import('./crypto.js');
    const data = JSON.parse(await decrypt(decodeURIComponent(match[1]), env));
    return data.author === true && (!data.exp || data.exp > Date.now());
  } catch {
    return false;
  }
}

export function parseCookies(request) {
  const cookie = request.headers.get('Cookie') || '';
  const result = {};
  cookie.split(';').forEach(c => {
    const parts = c.trim().split('=');
    if (parts.length >= 2) result[parts[0].trim()] = parts.slice(1).join('=');
  });
  return result;
}
