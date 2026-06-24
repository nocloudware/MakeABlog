import { jsonResponse, errorResponse, verifySession } from '../lib/utils.js';
import { getStats } from './stats.js';

export async function handleGetDashboard(request, env) {
  const isAuthor = await verifySession(request, env);
  if (!isAuthor) return errorResponse('Unauthorized', 401);

  const data = await getDashboardData(env);
  return jsonResponse(data);
}

async function getDashboardData(env) {
  const { results: posts } = await env.DB.prepare(`
    SELECT p.slug, p.title, p.created_at,
           GROUP_CONCAT(s.platform) as platforms
    FROM posts p
    LEFT JOIN social_shares s ON s.post_slug = p.slug AND s.status = 'published'
    WHERE p.status = 'published'
    GROUP BY p.slug
    ORDER BY p.created_at DESC
  `).all();

  const statsAll = await Promise.allSettled(
    posts.map(p => getStats(p.slug, env))
  );

  let totalLikes = 0, totalRTs = 0, totalReplies = 0;
  const byPlatform = { twitter: { likes: 0, rts: 0 }, bluesky: { likes: 0, rts: 0 } };
  const ranked = [];

  statsAll.forEach((result, i) => {
    if (result.status !== 'fulfilled') return;
    const { platforms } = result.value;
    let postLikes = 0, postRTs = 0;
    platforms.forEach(plat => {
      postLikes += plat.totals.likes || 0;
      postRTs += (plat.totals.retweets || plat.totals.reposts || 0);
      totalReplies += plat.totals.replies || 0;
      if (plat.platform === 'twitter') {
        byPlatform.twitter.likes += plat.totals.likes || 0;
        byPlatform.twitter.rts += plat.totals.retweets || 0;
      } else if (plat.platform === 'bluesky') {
        byPlatform.bluesky.likes += plat.totals.likes || 0;
        byPlatform.bluesky.rts += plat.totals.reposts || 0;
      }
    });
    totalLikes += postLikes;
    totalRTs += postRTs;
    ranked.push({ ...posts[i], likes: postLikes, rts: postRTs });
  });

  ranked.sort((a, b) => b.likes - a.likes);

  return {
    summary: { totalPosts: posts.length, totalLikes, totalRTs, totalReplies },
    topPosts: ranked.slice(0, 10),
    byPlatform,
    timeline: buildTimeline(posts),
  };
}

function buildTimeline(posts) {
  const months = {};
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months[key] = 0;
  }
  posts.forEach(p => {
    const key = p.created_at.slice(0, 7);
    if (key in months) months[key]++;
  });
  return months;
}
