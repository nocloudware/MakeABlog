import { errorResponse } from '../lib/utils.js';

export async function handleUploadImage(request, env) {
  const form = await request.formData();
  const file = form.get('image');
  if (!file || file.size === 0) return errorResponse('No image provided');

  if (file.size > 10 * 1024 * 1024) {
    return errorResponse('Image too large (max 10MB)', 413);
  }

  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowed.includes(file.type)) {
    return errorResponse('Invalid image type');
  }

  const buf = await file.arrayBuffer();
  return jsonResponse({
    size: buf.byteLength,
    type: file.type,
    name: file.name
  });
}
