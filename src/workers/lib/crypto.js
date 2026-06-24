const KEY_CACHE = new WeakMap();

async function getKey(env) {
  if (KEY_CACHE.has(env)) return KEY_CACHE.get(env);
  const keyBytes = Uint8Array.from(env.ENCRYPTION_KEY.match(/.{2}/g).map(b => parseInt(b, 16)));
  const key = await crypto.subtle.importKey(
    'raw', keyBytes, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']
  );
  KEY_CACHE.set(env, key);
  return key;
}

export async function encrypt(plaintext, env) {
  const key = await getKey(env);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv }, key, new TextEncoder().encode(plaintext)
  );
  const combined = new Uint8Array([...iv, ...new Uint8Array(enc)]);
  return btoa(String.fromCharCode(...combined));
}

export async function decrypt(ciphertext, env) {
  const key = await getKey(env);
  const bytes = Uint8Array.from(atob(ciphertext), c => c.charCodeAt(0));
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12)
  );
  return new TextDecoder().decode(plain);
}
