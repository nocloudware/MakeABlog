import { jsonResponse, errorResponse, RateLimitError, verifySession } from '../lib/utils.js';
import { decrypt } from '../lib/crypto.js';
import { publishToBluesky } from '../lib/bluesky.js';
import { publishToTwitter } from '../lib/twitter.js';
import { createDocumentRecord } from '../lib/atproto.js';

export async function handlePublish(request, env) {
  const body = await request.json();
  const { slug } = body;
  if (!slug) return errorResponse('Slug required');

  const post = await env.DB.prepare('SELECT * FROM posts WHERE slug = ?').bind(slug).first();
  if (!post) return errorResponse('Post not found', 404);

  const version = await env.DB.prepare(
    'SELECT * FROM post_versions WHERE slug = ? AND version = ?'
  ).bind(slug, post.current_version).first();

  if (!version) return errorResponse('Version not found', 404);

  const tokens = await env.DB.prepare('SELECT platform FROM social_tokens').all();
  const platforms = tokens.results.map(t => t.platform);

  const results = [];
  const errors = [];

  for (const platform of platforms) {
    try {
      let result;
      if (platform === 'bluesky') {
        result = await publishToBluesky({
          title: post.title,
          excerpt: version.excerpt,
          articleUrl: version.article_url,
          message: body.message
        }, env);
      } else if (platform === 'twitter') {
        result = await publishToTwitter(
          body.message || `${post.title}\n\n${version.excerpt}`,
          env
        );
      }

      const platformPostUrl = platform === 'bluesky' ? result.id : `https://x.com/i/web/status/${result.id}`;
      const atprotoUri = platform === 'bluesky' ? result.id : null;
      await env.DB.prepare(
        'INSERT INTO social_shares (post_slug, platform, platform_post_id, platform_post_url, atproto_uri, status) VALUES (?, ?, ?, ?, ?, ?)'
      ).bind(slug, platform, result.id, platformPostUrl, atprotoUri, 'published').run();

      results.push({ platform, id: result.id });
    } catch (err) {
      const msg = err instanceof RateLimitError ? `Rate limited: retry in ${err.retryAfter}ms` : err.message;
      await env.DB.prepare(
        'INSERT INTO social_shares (post_slug, platform, status, error_msg) VALUES (?, ?, ?, ?)'
      ).bind(slug, platform, 'failed', msg).run();
      errors.push({ platform, error: msg });
    }
  }

  return jsonResponse({ published: results, errors });
}

export async function handleDeleteSocialPost(request, env, platform, postId) {
  const isAuthor = await verifySession(request, env);
  if (!isAuthor) return errorResponse('Unauthorized', 401);

  const { deleteFromSocialPlatform } = await import('../lib/social-delete.js');
  try {
    await deleteFromSocialPlatform(platform, postId, env);
  } catch (err) {
    return errorResponse(`Failed to delete from ${platform}: ${err.message}`, 500);
  }

  await env.DB.prepare(
    "UPDATE social_shares SET status='deleted' WHERE platform_post_id=? AND platform=?"
  ).bind(postId, platform).run();

  return jsonResponse({ deleted: true, platform, postId });
}

export async function handleUnpublish(request, env) {
  const body = await request.json();
  const { slug, platform } = body;
  if (!slug) return errorResponse('Slug required');

  await env.DB.prepare(
    'DELETE FROM social_shares WHERE post_slug = ? AND platform = ?'
  ).bind(slug, platform || 'all').run();

  return jsonResponse({ unpublished: true });
}
