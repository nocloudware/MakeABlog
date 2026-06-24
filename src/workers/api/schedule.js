import { jsonResponse, errorResponse } from '../lib/utils.js';

export async function handleGetSchedules(request, env) {
  const { results } = await env.DB.prepare(
    'SELECT ps.*, p.title FROM publication_schedules ps JOIN posts p ON p.slug = ps.post_slug ORDER BY ps.created_at DESC'
  ).all();
  return jsonResponse({ schedules: results });
}

export async function handleCreateSchedule(request, env) {
  const body = await request.json();
  const { post_slug, name, schedule_type, platforms, message_template, custom_hashtags, scheduled_at, recurrence_interval, recurrence_unit, max_occurrences } = body;

  if (!post_slug) return errorResponse('post_slug required');

  const post = await env.DB.prepare('SELECT slug FROM posts WHERE slug = ?').bind(post_slug).first();
  if (!post) return errorResponse('Post not found', 404);

  const nextOccurrence = scheduled_at || new Date().toISOString();

  const result = await env.DB.prepare(
    'INSERT INTO publication_schedules (post_slug, name, schedule_type, platforms, message_template, custom_hashtags, scheduled_at, recurrence_interval, recurrence_unit, max_occurrences, next_occurrence) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).bind(
    post_slug, name || null, schedule_type || 'once',
    JSON.stringify(platforms || []), message_template || null,
    custom_hashtags || '', scheduled_at || null,
    recurrence_interval || null, recurrence_unit || null,
    max_occurrences || null, nextOccurrence
  ).run();

  return jsonResponse({ id: result.meta.last_row_id, post_slug, next_occurrence: nextOccurrence }, 201);
}

export async function handleDeleteSchedule(request, env, id) {
  await env.DB.prepare('DELETE FROM publication_schedules WHERE id = ?').bind(id).run();
  return jsonResponse({ deleted: true, id });
}
