import { jsonResponse } from '../lib/utils.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === '/backup' && request.method === 'POST') {
      const { results } = await env.DB.prepare('SELECT * FROM posts').all();
      const { results: versions } = await env.DB.prepare('SELECT * FROM post_versions').all();
      const { results: tokens } = await env.DB.prepare('SELECT * FROM social_tokens').all();
      const { results: settings } = await env.DB.prepare('SELECT * FROM settings').all();

      const backup = {
        timestamp: new Date().toISOString(),
        posts: results,
        versions,
        social_tokens: tokens,
        settings
      };

      return jsonResponse(backup);
    }

    return jsonResponse({ status: 'ok', service: 'MakeABlog Backup' });
  }
};
