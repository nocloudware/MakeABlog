import { jsonResponse } from '../lib/utils.js';

export async function getStats(slug, env) {
  const { results: shares } = await env.DB.prepare(`
    SELECT platform, platform_post_id, platform_post_url, shared_at
    FROM social_shares
    WHERE post_slug = ? AND status = 'published'
    ORDER BY shared_at DESC
  `).bind(slug).all();

  if (!shares.length) return { platforms: [] };

  const byPlatform = {};
  for (const s of shares) {
    if (!byPlatform[s.platform]) byPlatform[s.platform] = [];
    byPlatform[s.platform].push(s);
  }

  const tasks = [];
  if (byPlatform.twitter) tasks.push(fetchTwitterStats(byPlatform.twitter, env));
  if (byPlatform.bluesky) tasks.push(fetchBlueskyStats(byPlatform.bluesky, env));

  const results = await Promise.allSettled(tasks);

  return { platforms: results.filter(r => r.status === 'fulfilled').map(r => r.value) };
}

export async function handleGetStats(request, env, slug) {
  const stats = await getStats(slug, env);
  return new Response(JSON.stringify(stats), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=300',
      'Access-Control-Allow-Origin': '*'
    }
  });
}

async function fetchTwitterStats(shares, env) {
  const ids = shares.map(s => s.platform_post_id).join(',');
  const url = `https://api.twitter.com/2/tweets?ids=${ids}&tweet.fields=public_metrics,created_at`;
  const { buildOAuth1Header } = await import('../lib/twitter.js');
  const auth = await buildOAuth1Header('GET', url, env);
  const res = await fetch(url, { headers: { Authorization: auth } });
  if (!res.ok) throw new Error('Twitter API error');
  const { data } = await res.json();

  const posts = data.map(tweet => ({
    id: tweet.id,
    url: `https://x.com/i/web/status/${tweet.id}`,
    date: tweet.created_at,
    likes: tweet.public_metrics.like_count,
    retweets: tweet.public_metrics.retweet_count,
    replies: tweet.public_metrics.reply_count,
    quotes: tweet.public_metrics.quote_count,
    impressions: tweet.public_metrics.impression_count,
  }));

  const totals = posts.reduce((acc, p) => ({
    likes: acc.likes + p.likes,
    retweets: acc.retweets + p.retweets,
    replies: acc.replies + p.replies,
    quotes: acc.quotes + p.quotes,
    impressions: acc.impressions + p.impressions,
  }), { likes: 0, retweets: 0, replies: 0, quotes: 0, impressions: 0 });

  return { platform: 'twitter', totals, posts };
}

async function fetchBlueskyStats(shares, env) {
  const uris = shares.map(s => s.platform_post_url).join('&uris[]=');
  const res = await fetch(`https://public.api.bsky.app/xrpc/app.bsky.feed.getPosts?uris[]=${uris}`);
  if (!res.ok) throw new Error('Bluesky API error');
  const { posts } = await res.json();

  const mapped = posts.map(post => ({
    id: post.uri.split('/').pop(),
    url: `https://bsky.app/profile/${post.author.did}/post/${post.uri.split('/').pop()}`,
    date: post.record.createdAt,
    likes: post.likeCount || 0,
    reposts: post.repostCount || 0,
    replies: post.replyCount || 0,
    quotes: post.quoteCount || 0,
  }));

  const totals = mapped.reduce((acc, p) => ({
    likes: acc.likes + p.likes,
    reposts: acc.reposts + p.reposts,
    replies: acc.replies + p.replies,
    quotes: acc.quotes + p.quotes,
  }), { likes: 0, reposts: 0, replies: 0, quotes: 0 });

  return { platform: 'bluesky', totals, posts: mapped };
}
