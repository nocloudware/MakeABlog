import { parseMarkdown } from '../lib/markdown.js';
import { verifySession } from '../lib/utils.js';

const CSS = `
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
.card { display: flex; gap: 1rem; margin-bottom: 1.5rem; padding-bottom: 1.5rem; border-bottom: 1px solid #eee; cursor: pointer; text-decoration: none; color: inherit; }
.card:hover { opacity: 0.85; }
.card-img { width: 160px; min-width: 160px; aspect-ratio: 4/3; object-fit: cover; border-radius: 6px; background: #eee; }
.card-body { flex: 1; }
.card-title { font-size: 1.2rem; font-weight: 600; margin: 0 0 0.3rem; color: #0066cc; }
.card-excerpt { font-size: 0.9rem; color: #555; margin: 0 0 0.5rem; }
.card-meta { font-size: 0.8rem; color: #888; }
.card-stats { font-size: 0.8rem; color: #666; margin-top: 0.3rem; }
.card-actions { position: relative; }
.card-menu-btn { background: none; border: none; cursor: pointer; font-size: 1.2rem; color: #999; padding: 0.2rem 0.5rem; border-radius: 4px; }
.card-menu-btn:hover { background: #f0f0f0; color: #333; }
.card-menu { display: none; position: absolute; right: 0; top: 100%; background: #fff; border: 1px solid #ddd; border-radius: 6px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); z-index: 10; min-width: 160px; }
.card-menu.show { display: block; }
.card-menu a, .card-menu button { display: block; width: 100%; padding: 0.5rem 1rem; text-align: left; background: none; border: none; font-size: 0.9rem; color: #333; text-decoration: none; cursor: pointer; }
.card-menu a:hover, .card-menu button:hover { background: #f5f5f5; }
.btn-del { background: none; border: none; cursor: pointer; color: #c00; font-size: 0.9rem; padding: 0 0.3rem; }
.btn-del:hover { color: #900; }
.tabs { display: flex; gap: 0; margin-bottom: 1.5rem; border-bottom: 2px solid #eee; }
.tab { padding: 0.5rem 1.5rem; cursor: pointer; color: #666; border-bottom: 2px solid transparent; margin-bottom: -2px; }
.tab.active { color: #0066cc; border-bottom-color: #0066cc; }
.tab-content { display: none; }
.tab-content.active { display: block; }
.stats-panel { margin-top: 2rem; padding-top: 1.5rem; border-top: 1px solid #eee; }
.stats-panel h2 { font-size: 1.2rem; margin-top: 0; }
.stats-platform { margin-bottom: 0.5rem; }
.stats-header { display: flex; align-items: center; gap: 0.5rem; cursor: pointer; padding: 0.4rem 0; }
.stats-header:hover { background: #f9f9f9; }
.stats-toggle { font-size: 0.7rem; color: #999; width: 1rem; }
.stats-metrics { display: flex; gap: 0.8rem; font-size: 0.85rem; color: #555; }
.stats-metrics span { white-space: nowrap; }
.stats-sub { margin-left: 1.5rem; }
.stats-sub-item { display: flex; align-items: center; gap: 0.5rem; font-size: 0.8rem; color: #777; padding: 0.2rem 0; cursor: pointer; }
.stats-sub-item:hover { background: #f9f9f9; }
.stats-sub-item a { color: inherit; text-decoration: none; display: flex; gap: 0.5rem; flex: 1; }
.stats-sub-item a:hover { text-decoration: underline; }
.dash-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; margin-bottom: 1.5rem; }
.dash-card { text-align: center; padding: 1rem; background: #f9f9f9; border-radius: 8px; }
.dash-num { font-size: 1.8rem; font-weight: 700; color: #1a1a1a; }
.dash-label { font-size: 0.8rem; color: #888; }
.dash-table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
.dash-table th { text-align: left; padding: 0.5rem; border-bottom: 2px solid #eee; color: #888; font-weight: 600; }
.dash-table td { padding: 0.5rem; border-bottom: 1px solid #eee; }
.dash-bar { background: #f0f0f0; border-radius: 4px; height: 1.2rem; margin: 0.3rem 0; overflow: hidden; }
.dash-bar-fill { height: 100%; background: #0066cc; border-radius: 4px; }
.dash-timeline { display: flex; gap: 0.5rem; align-items: end; height: 4rem; margin-top: 0.5rem; }
.dash-timeline-bar { flex: 1; background: #0066cc; border-radius: 3px 3px 0 0; min-height: 2px; }
.dash-timeline-label { font-size: 0.65rem; color: #888; text-align: center; }
`;

function escapeHtml(str) {
  return (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderStatsJS(slug) {
  return `
<div id="social-stats"></div>
<script>
(async function(){
  try {
    const r = await fetch('/api/stats/${slug}');
    if(!r.ok) return;
    const d = await r.json();
    if(!d.platforms || !d.platforms.length) return;
    const container = document.getElementById('social-stats');
    let html = '<div class="stats-panel"><h2>Este art\u00edculo en redes sociales</h2>';
    d.platforms.forEach(function(p){
      const icon = p.platform === 'twitter' ? '𝕏' : '🦋';
      const name = p.platform === 'twitter' ? 'Twitter/X' : 'Bluesky';
      const hasExpand = p.posts && p.posts.length > 1;
      html += '<div class="stats-platform">';
      html += '<div class="stats-header" onclick="this.nextElementSibling.classList.toggle(\'show\');this.querySelector(\'.stats-toggle\').textContent=this.nextElementSibling.classList.contains(\'show\')?\'\u25BC\':\'\u25B6\'">';
      html += '<span class="stats-toggle">' + (hasExpand ? '\u25B6' : '') + '</span>';
      html += '<strong>' + icon + ' ' + name + '</strong>&nbsp;';
      html += '<span class="stats-metrics">';
      html += '<span>\u2764\uFE0F ' + (p.totals.likes||0) + '</span>';
      html += '<span>\uD83D\uDD01 ' + ((p.totals.retweets||p.totals.reposts||0)) + '</span>';
      html += '<span>\uD83D\uDCAC ' + (p.totals.replies||0) + '</span>';
      if(p.platform === 'twitter') html += '<span>\uD83D\uDCCA ' + (p.totals.impressions||0) + '</span>';
      html += '</span></div>';
      if(hasExpand){
        html += '<div class="stats-sub" style="display:none">';
        p.posts.forEach(function(sp){
          html += '<div class="stats-sub-item"><a href="' + sp.url + '" target="_blank" rel="noopener">';
          html += '<span>' + new Date(sp.date).toLocaleDateString('es') + '</span>';
          html += '<span>\u2764\uFE0F ' + (sp.likes||0) + '</span>';
          html += '<span>\uD83D\uDD01 ' + (sp.retweets||sp.reposts||0) + '</span>';
          html += '<span>\uD83D\uDCAC ' + (sp.replies||0) + '</span>';
          if(sp.impressions) html += '<span>\uD83D\uDCCA ' + sp.impressions + '</span>';
          html += '</a></div>';
        });
        html += '</div>';
      }
      html += '</div>';
    });
    html += '</div>';
    container.innerHTML = html;
  } catch(e){}
})();
</script>`;
}

function buildPage(title, excerpt, imageUrl, html, slug, baseUrl, atprotoUri, version) {
  const ogImage = imageUrl || `${baseUrl}/og-default.png`;
  const atprotoLink = atprotoUri ? `<link rel="site.standard.document" href="${escapeHtml(atprotoUri)}">` : '';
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
  <style>${CSS}</style>
</head>
<body>
  <article>
    <h1>${escapeHtml(title)}</h1>
    <div class="meta">${escapeHtml(excerpt || '')}</div>
    ${html}
    ${renderStatsJS(slug)}
  </article>
</body>
</html>`;
}

function cardHTML(post, baseUrl, isAuthor) {
  const img = post.image_url_cache
    ? `<img class="card-img" src="${escapeHtml(post.image_url_cache)}" alt="" loading="lazy">`
    : `<div class="card-img"></div>`;
  const actions = isAuthor ? `
    <div class="card-actions">
      <button class="card-menu-btn" onclick="event.stopPropagation();this.nextElementSibling.classList.toggle('show')">···</button>
      <div class="card-menu">
        <a href="/editor?slug=${post.slug}">Editar artículo</a>
        <button onclick="event.stopPropagation();if(confirm('¿Eliminar artículo permanentemente?'))fetch('/api/posts/${post.slug}',{method:'DELETE'}).then(r=>{if(r.ok)location.reload()})">Eliminar artículo...</button>
      </div>
    </div>` : '';
  return `<a href="${baseUrl}/post/${post.slug}" target="_blank" class="card">
    ${img}
    <div class="card-body">
      <h2 class="card-title">${escapeHtml(post.title)}</h2>
      <p class="card-excerpt">${escapeHtml(post.excerpt_cache || '')}</p>
      <div class="card-meta">📅 ${new Date(post.created_at).toLocaleDateString('es')}  ·  ⏱ ${post.reading_time || '?'} min de lectura</div>
      <div class="card-stats" id="stats-${post.slug}">Cargando estadísticas...</div>
      ${actions}
    </div>
  </a>`;
}

function buildPublicHome(posts, baseUrl, blogName) {
  const items = posts.map(p => cardHTML(p, baseUrl, false)).join('');

  const statsJS = posts.map(p => `
    (async function(){
      try {
        const r = await fetch('/api/stats/${p.slug}');
        if(!r.ok) return;
        const d = await r.json();
        const el = document.getElementById('stats-${p.slug}');
        if(!el||!d.platforms||!d.platforms.length){if(el)el.textContent='';return;}
        const parts = d.platforms.map(function(pf){
          const icon = pf.platform === 'twitter' ? '𝕏' : '🦋';
          return icon + ' ❤️ ' + (pf.totals.likes||0) + '  🔁 ' + ((pf.totals.retweets||pf.totals.reposts||0));
        });
        el.textContent = parts.join('    ');
      } catch(e){}
    })();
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
  <style>${CSS}</style>
</head>
<body>
  <h1>${escapeHtml(blogName)}</h1>
  ${items}
<script>
${statsJS}
</script>
</body>
</html>`;
}

function buildAuthorHome(posts, baseUrl, blogName, dashboardData) {
  const items = posts.map(p => cardHTML(p, baseUrl, true)).join('');

  const statsJS = posts.map(p => `
    (async function(){
      try {
        const r = await fetch('/api/stats/${p.slug}');
        if(!r.ok) return;
        const d = await r.json();
        const el = document.getElementById('stats-${p.slug}');
        if(!el||!d.platforms||!d.platforms.length){if(el)el.textContent='';return;}
        const parts = d.platforms.map(function(pf){
          const icon = pf.platform === 'twitter' ? '𝕏' : '🦋';
          const delBtn = '<button class="btn-del" onclick="event.stopPropagation();deleteSocialPost(\\'' + pf.platform + '\\',\\'' + (pf.posts&&pf.posts[0]?pf.posts[0].id:'') + '\\')" title="Eliminar">✕</button>';
          return icon + ' ❤️ ' + (pf.totals.likes||0) + '  🔁 ' + ((pf.totals.retweets||pf.totals.reposts||0)) + ' ' + delBtn;
        });
        el.innerHTML = parts.join('    ');
      } catch(e){}
    })();
  `).join('');

  let dashHTML = '';
  if (dashboardData) {
    const d = dashboardData;
    const totalInt = d.summary.totalLikes + d.summary.totalRTs + d.summary.totalReplies;
    const twitterPct = totalInt ? Math.round((d.byPlatform.twitter.likes + d.byPlatform.twitter.rts) / totalInt * 100) : 0;
    const blueskyPct = totalInt ? Math.round((d.byPlatform.bluesky.likes + d.byPlatform.bluesky.rts) / totalInt * 100) : 0;

    const topRows = d.topPosts.map((p, i) => {
      const icons = p.platforms ? p.platforms.split(',').map(pf => pf.trim() === 'twitter' ? '𝕏' : '🦋').join(' ') : '';
      return `<tr><td>${i+1}</td><td>${escapeHtml(p.title)}</td><td>${p.likes}</td><td>${p.rts}</td><td>${icons}</td></tr>`;
    }).join('');

    const maxTimeline = Math.max(...Object.values(d.timeline), 1);
    const timelineBars = Object.entries(d.timeline).map(([month, count]) => {
      const h = Math.max(2, (count / maxTimeline) * 100);
      const shortLabel = month.slice(5, 7);
      return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:end;height:100%"><div class="dash-timeline-bar" style="height:${h}%"></div><div class="dash-timeline-label">${shortLabel}</div></div>`;
    }).join('');

    dashHTML = `
    <div class="dash-grid">
      <div class="dash-card"><div class="dash-num">${d.summary.totalPosts}</div><div class="dash-label">Artículos publicados</div></div>
      <div class="dash-card"><div class="dash-num">${d.summary.totalLikes}</div><div class="dash-label">Likes totales</div></div>
      <div class="dash-card"><div class="dash-num">${d.summary.totalRTs}</div><div class="dash-label">RTs / Reposts</div></div>
      <div class="dash-card"><div class="dash-num">${d.summary.totalReplies}</div><div class="dash-label">Respuestas totales</div></div>
    </div>
    <h3>Artículos más populares (por total de likes)</h3>
    <table class="dash-table">
      <thead><tr><th>#</th><th>Título</th><th>Likes</th><th>RTs</th><th>Redes</th></tr></thead>
      <tbody>${topRows}</tbody>
    </table>
    <h3>Actividad por red social</h3>
    <div>𝕏 Twitter/X <div class="dash-bar"><div class="dash-bar-fill" style="width:${twitterPct}%"></div></div> ${twitterPct}% de las interacciones</div>
    <div>🦋 Bluesky <div class="dash-bar"><div class="dash-bar-fill" style="width:${blueskyPct}%"></div></div> ${blueskyPct}% de las interacciones</div>
    <h3>Publicaciones en el tiempo (últimos 12 meses)</h3>
    <div class="dash-timeline">${timelineBars}</div>`;
  }

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(blogName)}</title>
  <meta property="og:title" content="${escapeHtml(blogName)}">
  <meta property="og:url" content="${baseUrl}/">
  <meta name="twitter:card" content="summary">
  <style>${CSS}</style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:center">
    <h1>${escapeHtml(blogName)}</h1>
    <a href="/editor" style="text-decoration:none;background:#0066cc;color:#fff;padding:0.5rem 1rem;border-radius:6px;font-size:0.9rem">+ Nuevo artículo</a>
  </div>
  <div class="tabs">
    <div class="tab active" onclick="switchTab('articles',this)">Artículos</div>
    <div class="tab" onclick="switchTab('dashboard',this);loadDashboard()">Dashboard</div>
  </div>
  <div id="tab-articles" class="tab-content active">${items}</div>
  <div id="tab-dashboard" class="tab-content">${dashHTML || '<p>Cargando dashboard...</p>'}</div>
<script>
function switchTab(name,btn){
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(t=>t.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('tab-'+name).classList.add('active');
}
function deleteSocialPost(platform,postId){
  if(!confirm('Eliminar este post de '+platform+'?')) return;
  fetch('/api/publish/'+platform+'/'+postId,{method:'DELETE'}).then(r=>{
    if(r.ok) location.reload();
    else r.json().then(d=>alert(d.error||'Error al eliminar'));
  });
}
${!dashHTML ? `
async function loadDashboard(){
  try {
    const r = await fetch('/api/dashboard');
    if(!r.ok) return;
    const d = await r.json();
    const el = document.getElementById('tab-dashboard');
    if(!el) return;
    const totalInt = d.summary.totalLikes + d.summary.totalRTs + d.summary.totalReplies;
    const twPct = totalInt ? Math.round((d.byPlatform.twitter.likes + d.byPlatform.twitter.rts) / totalInt * 100) : 0;
    const bsPct = totalInt ? Math.round((d.byPlatform.bluesky.likes + d.byPlatform.bluesky.rts) / totalInt * 100) : 0;
    const topRows = d.topPosts.map(function(p,i){
      const icons = p.platforms ? p.platforms.split(',').map(function(pf){return pf.trim()==='twitter'?'𝕏':'🦋'}).join(' ') : '';
      return '<tr><td>'+(i+1)+'</td><td>'+p.title+'</td><td>'+p.likes+'</td><td>'+p.rts+'</td><td>'+icons+'</td></tr>';
    }).join('');
    const maxTl = Math.max.apply(null,Object.values(d.timeline).concat([1]));
    const tlBars = Object.entries(d.timeline).map(function(e){
      const h = Math.max(2, (e[1] / maxTl) * 100);
      return '<div style=\"flex:1;display:flex;flex-direction:column;align-items:center;justify-content:end;height:100%\"><div class=\"dash-timeline-bar\" style=\"height:'+h+'%\"></div><div class=\"dash-timeline-label\">'+e[0].slice(5,7)+'</div></div>';
    }).join('');
    el.innerHTML = '<div class=\"dash-grid\"><div class=\"dash-card\"><div class=\"dash-num\">'+d.summary.totalPosts+'</div><div class=\"dash-label\">Artículos publicados</div></div><div class=\"dash-card\"><div class=\"dash-num\">'+d.summary.totalLikes+'</div><div class=\"dash-label\">Likes totales</div></div><div class=\"dash-card\"><div class=\"dash-num\">'+d.summary.totalRTs+'</div><div class=\"dash-label\">RTs / Reposts</div></div><div class=\"dash-card\"><div class=\"dash-num\">'+d.summary.totalReplies+'</div><div class=\"dash-label\">Respuestas totales</div></div></div><h3>Artículos más populares (por total de likes)</h3><table class=\"dash-table\"><thead><tr><th>#</th><th>Título</th><th>Likes</th><th>RTs</th><th>Redes</th></tr></thead><tbody>'+topRows+'</tbody></table><h3>Actividad por red social</h3><div>𝕏 Twitter/X <div class=\"dash-bar\"><div class=\"dash-bar-fill\" style=\"width:'+twPct+'%\"></div></div> '+twPct+'% de las interacciones</div><div>🦋 Bluesky <div class=\"dash-bar\"><div class=\"dash-bar-fill\" style=\"width:'+bsPct+'%\"></div></div> '+bsPct+'% de las interacciones</div><h3>Publicaciones en el tiempo (últimos 12 meses)</h3><div class=\"dash-timeline\">'+tlBars+'</div>';
  } catch(e){}
}
` : ''}
</script>
</body>
</html>`;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const baseUrl = env.BASE_URL || `https://${env.BLOG_NAME || 'blog'}.pages.dev`;

    if (path === '/') {
      const isAuthor = await verifySession(request, env);
      const { results } = await env.DB.prepare(
        "SELECT p.slug, p.title, p.excerpt_cache, p.image_url_cache, p.created_at, v.reading_time FROM posts p LEFT JOIN post_versions v ON v.slug = p.slug AND v.version = p.current_version WHERE p.status = 'published' ORDER BY p.created_at DESC LIMIT 50"
      ).all();

      if (isAuthor) {
        return new Response(buildAuthorHome(results, baseUrl, env.BLOG_NAME, null), {
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-cache, must-revalidate'
          }
        });
      }

      return new Response(buildPublicHome(results, baseUrl, env.BLOG_NAME), {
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
