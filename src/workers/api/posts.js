import { jsonResponse, errorResponse, slugify, truncate, estimateReadingTime } from '../lib/utils.js';
import { createRelease, getImageUrl } from '../lib/releases.js';
import { encrypt, decrypt } from '../lib/crypto.js';
import { deleteFromSocialPlatform } from '../lib/social-delete.js';

export async function handleGetPosts(request, env) {
  const { results } = await env.DB.prepare(
    'SELECT slug, title, author, excerpt_cache, image_url_cache, status, current_version, created_at, updated_at FROM posts WHERE status = ? ORDER BY created_at DESC'
  ).bind('published').all();
  return jsonResponse({ posts: results });
}

export async function handleGetPost(request, env, slug) {
  const version = new URL(request.url).searchParams.get('v');
  let query;
  if (version) {
    query = env.DB.prepare('SELECT * FROM post_versions WHERE slug = ? AND version = ?').bind(slug, parseInt(version));
  } else {
    query = env.DB.prepare('SELECT v.* FROM post_versions v JOIN posts p ON p.slug = v.slug WHERE p.slug = ? AND v.version = p.current_version').bind(slug);
  }
  const post = await query.first();
  if (!post) return errorResponse('Post not found', 404);
  return jsonResponse({ post });
}

export async function handleCreatePost(request, env) {
  const form = await request.formData();
  const title = form.get('title')?.toString() || '';
  const content = form.get('content')?.toString() || '';
  const image = form.get('image');
  const hashtags = form.get('hashtags')?.toString() || '';

  if (!title || !content) return errorResponse('Title and content required');

  const slug = slugify(title);
  const excerpt = truncate(content.replace(/[#*`\[\]]/g, '').trim(), 200);
  const wordCount = content.trim().split(/\s+/).length;
  const readingTime = estimateReadingTime(content);

  let imageUrl = null;
  let releaseId = null;
  let releaseTag = null;
  let releaseUrl = null;
  let metaUrl = null;

  try {
    const tag = `post-${slug}-v1`;
    let imageBlob = null;
    if (image && image.size > 0) {
      imageBlob = await image.arrayBuffer();
    }
    const meta = { title, slug, excerpt, wordCount, readingTime, hashtags, publishedAt: new Date().toISOString() };
    const result = await createRelease(env, tag, slug, content, imageBlob || null, meta);
    releaseId = result.releaseId;
    releaseTag = result.releaseTag;
    releaseUrl = result.releaseUrl;
    const articleAsset = result.assets.find(a => a.name === 'article.md');
    const metaAsset = result.assets.find(a => a.name === 'meta.json');
    metaUrl = metaAsset?.url || '';
    if (imageBlob) {
      const imgAsset = result.assets.find(a => a.name === 'featured.webp');
      imageUrl = imgAsset?.url || null;
    }
  } catch (err) {
    return errorResponse(`Failed to create release: ${err.message}`, 500);
  }

  await env.DB.prepare(
    'INSERT INTO posts (slug, current_release_id, current_version, title, excerpt_cache, image_url_cache, default_hashtags) VALUES (?, ?, 1, ?, ?, ?, ?)'
  ).bind(slug, releaseId, title, excerpt, imageUrl, hashtags).run();

  await env.DB.prepare(
    'INSERT INTO post_versions (slug, version, release_id, release_tag, release_url, article_url, image_url, meta_url, excerpt, word_count, reading_time) VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).bind(slug, releaseId, releaseTag, releaseUrl, '', imageUrl, metaUrl, excerpt, wordCount, readingTime).run();

  const versionRow = await env.DB.prepare('SELECT article_url FROM post_versions WHERE slug = ? AND version = 1').bind(slug).first();
  if (versionRow) {
    await env.DB.prepare('UPDATE post_versions SET article_url = ? WHERE slug = ? AND version = 1').bind(versionRow.article_url, slug).run();
  }

  return jsonResponse({ slug, releaseId, releaseUrl, imageUrl }, 201);
}

export async function handleUpdatePost(request, env, slug) {
  const existing = await env.DB.prepare('SELECT * FROM posts WHERE slug = ?').bind(slug).first();
  if (!existing) return errorResponse('Post not found', 404);

  const form = await request.formData();
  const title = form.get('title')?.toString() || existing.title;
  const content = form.get('content')?.toString() || '';
  const image = form.get('image');
  const changeDesc = form.get('change_description')?.toString() || '';

  if (!content) return errorResponse('Content required');

  const newVersion = existing.current_version + 1;
  const excerpt = truncate(content.replace(/[#*`\[\]]/g, '').trim(), 200);
  const wordCount = content.trim().split(/\s+/).length;
  const readingTime = estimateReadingTime(content);

  let imageUrl = existing.image_url_cache;
  let releaseId, releaseTag, releaseUrl, metaUrl;

  try {
    const tag = `post-${slug}-v${newVersion}`;
    let imageBlob = null;
    if (image && image.size > 0) {
      imageBlob = await image.arrayBuffer();
    }
    const meta = { title, slug, excerpt, wordCount, readingTime, publishedAt: new Date().toISOString() };
    const result = await createRelease(env, tag, slug, content, imageBlob || null, meta);
    releaseId = result.releaseId;
    releaseTag = result.releaseTag;
    releaseUrl = result.releaseUrl;
    metaUrl = result.assets.find(a => a.name === 'meta.json')?.url || '';
    if (imageBlob) {
      const imgAsset = result.assets.find(a => a.name === 'featured.webp');
      imageUrl = imgAsset?.url || imageUrl;
    }
  } catch (err) {
    return errorResponse(`Failed to create release: ${err.message}`, 500);
  }

  await env.DB.prepare(
    'INSERT INTO post_versions (slug, version, release_id, release_tag, release_url, article_url, image_url, meta_url, excerpt, word_count, reading_time, change_description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).bind(slug, newVersion, releaseId, releaseTag, releaseUrl, '', imageUrl, metaUrl, excerpt, wordCount, readingTime, changeDesc).run();

  const versionRow = await env.DB.prepare('SELECT article_url FROM post_versions WHERE slug = ? AND version = ?').bind(slug, newVersion).first();
  if (versionRow) {
    await env.DB.prepare('UPDATE post_versions SET article_url = ? WHERE slug = ? AND version = ?').bind(versionRow.article_url, slug, newVersion).run();
  }

  await env.DB.prepare(
    'UPDATE posts SET current_release_id = ?, current_version = ?, title = ?, excerpt_cache = ?, image_url_cache = ?, updated_at = CURRENT_TIMESTAMP WHERE slug = ?'
  ).bind(releaseId, newVersion, title, excerpt, imageUrl, slug).run();

  return jsonResponse({ slug, version: newVersion, releaseId, releaseUrl, imageUrl });
}

export async function handleDeletePost(request, env, slug) {
  const post = await env.DB.prepare('SELECT * FROM posts WHERE slug = ?').bind(slug).first();
  if (!post) return errorResponse('Post not found', 404);

  const { results: shares } = await env.DB.prepare(
    "SELECT * FROM social_shares WHERE post_slug = ? AND status = 'published'"
  ).bind(slug).all();

  const deleteResults = await Promise.allSettled(
    shares.map(s => deleteFromSocialPlatform(s.platform, s.platform_post_id, env)
    .then(() => env.DB.prepare(
      "UPDATE social_shares SET status='deleted' WHERE id=?"
    ).bind(s.id).run()))
  );

  await env.DB.prepare(
    'INSERT INTO post_deletions (slug, reason, last_release_id) VALUES (?, ?, ?)'
  ).bind(slug, 'User deleted', post.current_release_id).run();

  await env.DB.prepare("UPDATE posts SET status='deleted', updated_at=CURRENT_TIMESTAMP WHERE slug=?").bind(slug).run();

  const failed = deleteResults.filter(r => r.status === 'rejected');
  return jsonResponse({ deleted: true, slug, socialDeleted: shares.length - failed.length, socialFailed: failed.length });
}
