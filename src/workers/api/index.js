import { jsonResponse, errorResponse } from '../lib/utils.js';
import { handleGetPosts, handleGetPost, handleCreatePost, handleUpdatePost, handleDeletePost } from './posts.js';
import { handleUploadImage } from './media.js';
import { handleSocialConnect, handleSocialStatus, handleSocialDisconnect } from './social-auth.js';
import { handlePublish, handleUnpublish } from './publish.js';
import { handleGetSchedules, handleCreateSchedule, handleDeleteSchedule } from './schedule.js';
import { handleGetHashtags, handleUpdateHashtags } from './hashtags.js';

function parsePath(url) {
  const path = new URL(url).pathname;
  return path.split('/').filter(Boolean);
}

export default {
  async fetch(request, env, ctx) {
    const segments = parsePath(request.url);
    const method = request.method;

    if (method === 'GET' && segments.length === 0) {
      return jsonResponse({ status: 'ok', service: 'MakeABlog API' });
    }

    if (segments[0] === 'api') {
      if (segments[1] === 'posts' && segments.length === 2) {
        if (method === 'GET') return handleGetPosts(request, env);
        if (method === 'POST') return handleCreatePost(request, env);
      }
      if (segments[1] === 'posts' && segments[3]) {
        const slug = segments[2];
        if (method === 'GET') return handleGetPost(request, env, slug);
        if (method === 'PUT') return handleUpdatePost(request, env, slug);
        if (method === 'DELETE') return handleDeletePost(request, env, slug);
      }
      if (segments[1] === 'media' && segments[2] === 'upload' && method === 'POST') {
        return handleUploadImage(request, env);
      }
      if (segments[1] === 'publish' && method === 'POST') return handlePublish(request, env);
      if (segments[1] === 'publish' && method === 'DELETE') return handleUnpublish(request, env);
      if (segments[1] === 'schedule' && segments.length === 2) {
        if (method === 'GET') return handleGetSchedules(request, env);
        if (method === 'POST') return handleCreateSchedule(request, env);
      }
      if (segments[1] === 'schedule' && segments[2] && method === 'DELETE') {
        return handleDeleteSchedule(request, env, segments[2]);
      }
      if (segments[1] === 'social' && segments[2] === 'connect' && method === 'POST') {
        return handleSocialConnect(request, env);
      }
      if (segments[1] === 'social' && segments[2] === 'status' && method === 'GET') {
        return handleSocialStatus(request, env);
      }
      if (segments[1] === 'social' && segments[3] === 'disconnect' && method === 'DELETE') {
        return handleSocialDisconnect(request, env, segments[2]);
      }
      if (segments[1] === 'hashtags' && segments.length === 2 && method === 'GET') {
        return handleGetHashtags(request, env);
      }
      if (segments[1] === 'hashtags' && segments[2] && method === 'PUT') {
        return handleUpdateHashtags(request, env, segments[2]);
      }
      if (segments[1] === 'settings' && method === 'GET') {
        const { results } = await env.DB.prepare('SELECT key, value FROM settings').all();
        const settings = {};
        for (const r of results) settings[r.key] = r.value;
        return jsonResponse({ settings });
      }
    }

    return errorResponse('Not found', 404);
  }
};
