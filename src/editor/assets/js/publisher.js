const API_BASE = '/api';

export async function publishPost(title, content, imageBlob, hashtags) {
  const form = new FormData();
  form.append('title', title);
  form.append('content', content);
  if (imageBlob) {
    form.append('image', imageBlob, 'featured.webp');
  }
  form.append('hashtags', hashtags || '');

  const res = await fetch(`${API_BASE}/posts`, {
    method: 'POST',
    body: form
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Publish failed');
  }

  return res.json();
}

export async function updatePost(slug, title, content, imageBlob, changeDescription) {
  const form = new FormData();
  form.append('title', title);
  form.append('content', content);
  if (imageBlob) {
    form.append('image', imageBlob, 'featured.webp');
  }
  if (changeDescription) {
    form.append('change_description', changeDescription);
  }

  const res = await fetch(`${API_BASE}/posts/${slug}`, {
    method: 'PUT',
    body: form
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Update failed');
  }

  return res.json();
}

export async function deletePost(slug) {
  const res = await fetch(`${API_BASE}/posts/${slug}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Delete failed');
  return res.json();
}

export async function listPosts() {
  const res = await fetch(`${API_BASE}/posts`);
  if (!res.ok) throw new Error('List failed');
  return res.json();
}

export async function getPost(slug) {
  const res = await fetch(`${API_BASE}/posts/${slug}`);
  if (!res.ok) throw new Error('Get failed');
  return res.json();
}
