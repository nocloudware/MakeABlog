import { parseMarkdown } from '../lib/markdown.js';

function escapeHtml(str) {
  return (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildPage(title, excerpt, imageUrl, html, slug, baseUrl, atprotoUri, version) {
  const ogImage = imageUrl || `${baseUrl}/og-default.png`;
  const atprotoLink = atprotoUri ? `<link rel="site.standard.document" href="${atprotoUri}">` : '';
  const canonical = `${baseUrl}/post/${slug}`;
  const versionMeta = version ? `<meta name="makeablog:version" content="${version}">` : '';

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(excerpt || '')}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(excerpt || '')}">
  <meta property="og:image" content="${escapeHtml(ogImage)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:url" content="${canonical}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(excerpt || '')}">
  <meta name="twitter:image" content="${escapeHtml(ogImage)}">
  ${atprotoLink}
  <link rel="canonical" href="${canonical}">
  ${versionMeta}
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 720px; margin: 0 auto; padding: 2rem 1rem; line-height: 1.7; color: #1a1a1a; }
    h1 { font-size: 2rem; margin-bottom: 0.5rem; }
    h2 { font-size: 1.5rem; margin-top: 2rem; }
    h3 { font-size: 1.25rem; }
    img { max-width: 100%; height: auto; border-radius: 8px; }
    a { color: #0066cc; }
    code { background: #f4f4f4; padding: 0.2em 0.4em; border-radius: 3px; }
    pre { background: #f4f4f4; padding: 1rem; border-radius: 6px; overflow-x: auto; }
    ul { padding-left: 1.5rem; }
    .meta { color: #666; font-size: 0.9rem; margin-bottom: 2rem; }
  </style>
</head>
<body>
  <article>
    <h1>${escapeHtml(title)}</h1>
    <div class="meta">${escapeHtml(excerpt || '')}</div>
    ${html}
  </article>
</body>
</html>`;
}

function buildIndexPage(posts, baseUrl, blogName) {
  const items = posts.map(p => `
    <li>
      <a href="${baseUrl}/post/${p.slug}">${escapeHtml(p.title)}</a>
      <div class="meta">${escapeHtml(p.excerpt_cache || '')}</div>
    </li>
  `).join('');

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(blogName)}</title>
  <meta property="og:title" content="${escapeHtml(blogName)}">
  <meta property="og:url" content="${baseUrl}/">
  <meta name="twitter:card" content="summary">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 720px; margin: 0 auto; padding: 2rem 1rem; line-height: 1.7; color: #1a1a1a; }
    h1 { font-size: 2rem; }
    ul { list-style: none; padding: 0; }
    li { margin-bottom: 1.5rem; padding-bottom: 1rem; border-bottom: 1px solid #eee; }
    a { color: #0066cc; text-decoration: none; font-size: 1.25rem; font-weight: 600; }
    a:hover { text-decoration: underline; }
    .meta { color: #666; font-size: 0.9rem; margin-top: 0.25rem; }
  </style>
</head>
<body>
  <h1>${escapeHtml(blogName)}</h1>
  <ul>${items}</ul>
</body>
</html>`;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const baseUrl = env.BASE_URL || `https://${env.BLOG_NAME || 'blog'}.pages.dev`;

    if (path === '/') {
      const { results } = await env.DB.prepare(
        'SELECT slug, title, excerpt_cache FROM posts WHERE status = ? ORDER BY created_at DESC LIMIT 50'
      ).bind('published').all();
      return new Response(buildIndexPage(results, baseUrl, env.BLOG_NAME), {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=300'
        }
      });
    }

    if (path === '/.well-known/site.standard.publication') {
      const row = await env.DB.prepare(
        "SELECT value FROM settings WHERE key = 'atproto_publication_uri'"
      ).first();
      return new Response(row?.value || '', {
        headers: { 'Content-Type': 'text/plain' }
      });
    }

    const postMatch = path.match(/^\/post\/([^/]+)\/?$/);
    if (postMatch) {
      const slug = postMatch[1];
      const version = url.searchParams.get('v');

      let query;
      if (version) {
        query = env.DB.prepare(
          'SELECT v.*, p.title FROM post_versions v JOIN posts p ON p.slug = v.slug WHERE v.slug = ? AND v.version = ?'
        ).bind(slug, parseInt(version));
      } else {
        query = env.DB.prepare(
          'SELECT v.*, p.title FROM post_versions v JOIN posts p ON p.slug = v.slug WHERE v.slug = ? AND v.version = p.current_version'
        ).bind(slug);
      }

      const post = await query.first();
      if (!post) {
        return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain' } });
      }

      let articleContent = '';
      try {
        const res = await fetch(post.article_url);
        if (res.ok) articleContent = await res.text();
      } catch {}

      const html = parseMarkdown(articleContent);
      const cacheHeader = version
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=3600, stale-while-revalidate=86400';

      return new Response(
        buildPage(post.title, post.excerpt, post.image_url, html, slug, baseUrl, post.atproto_uri, post.version),
        {
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': cacheHeader
          }
        }
      );
    }

    return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain' } });
  }
};
