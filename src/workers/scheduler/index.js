import { publishToBluesky } from '../lib/bluesky.js';
import { publishToTwitter } from '../lib/twitter.js';
import { RateLimitError } from '../lib/utils.js';

async function executeSchedule(schedule, env) {
  const { id, post_slug, platforms, message_template } = schedule;

  const post = await env.DB.prepare('SELECT * FROM posts WHERE slug = ?').bind(post_slug).first();
  if (!post || post.status !== 'published') return;

  const version = await env.DB.prepare(
    'SELECT * FROM post_versions WHERE slug = ? AND version = ?'
  ).bind(post_slug, post.current_version).first();
  if (!version) return;

  const platformList = JSON.parse(platforms || '[]');
  const message = message_template || `${post.title}\n\n${version.excerpt || ''}`;

  for (const platform of platformList) {
    try {
      let result;
      if (platform === 'bluesky') {
        result = await publishToBluesky({
          title: post.title,
          excerpt: version.excerpt,
          articleUrl: version.article_url,
          message
        }, env);
      } else if (platform === 'twitter') {
        result = await publishToTwitter(message, env);
      }

      await env.DB.prepare(
        'INSERT INTO publication_history (schedule_id, post_slug, platform, status, platform_post_id) VALUES (?, ?, ?, ?, ?)'
      ).bind(id, post_slug, platform, 'success', result?.id || '').run();

      await env.DB.prepare(
        'INSERT INTO social_shares (post_slug, platform, platform_post_id, status) VALUES (?, ?, ?, ?)'
      ).bind(post_slug, platform, result?.id || '', 'published').run();

    } catch (err) {
      const isRateLimit = err instanceof RateLimitError;
      await env.DB.prepare(
        'INSERT INTO publication_history (schedule_id, post_slug, platform, status, error_msg) VALUES (?, ?, ?, ?, ?)'
      ).bind(id, post_slug, platform, isRateLimit ? 'rate_limited' : 'failed', err.message).run();
    }
  }

  await env.DB.prepare(
    'UPDATE publication_schedules SET occurrence_count = occurrence_count + 1, status = ? WHERE id = ?'
  ).bind(schedule.schedule_type === 'once' ? 'completed' : 'active', id).run();
}

export default {
  async scheduled(event, env, ctx) {
    const now = new Date().toISOString();

    const { results: due } = await env.DB.prepare(`
      SELECT ps.*, p.title, v.article_url, v.image_url, v.excerpt
      FROM publication_schedules ps
      JOIN posts p ON p.slug = ps.post_slug AND p.status = 'published'
      JOIN post_versions v ON v.slug = p.slug AND v.version = p.current_version
      WHERE ps.status = 'active'
        AND ps.next_occurrence <= ?
        AND (ps.max_occurrences IS NULL OR ps.occurrence_count < ps.max_occurrences)
      ORDER BY ps.next_occurrence ASC LIMIT 5
    `).bind(now).all();

    for (const s of due) {
      ctx.waitUntil(executeSchedule(s, env));
    }
  }
};
