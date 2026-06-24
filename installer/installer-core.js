const GITHUB_API = 'https://api.github.com';
const CF_API = 'https://api.cloudflare.com/client/v4';

async function verifyGithubToken(token) {
  const res = await fetch(`${GITHUB_API}/user`, {
    headers: { 'Authorization': `token ${token}` }
  });
  if (!res.ok) throw new Error('Invalid GitHub token');
  return res.json();
}

async function verifyCloudflareToken(token) {
  const res = await fetch(`${CF_API}/user/tokens/verify`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error('Invalid Cloudflare token');
  return res.json();
}

async function createGithubRepo(token, name, isPrivate = true) {
  const res = await fetch(`${GITHUB_API}/user/repos`, {
    method: 'POST',
    headers: {
      'Authorization': `token ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name,
      private: isPrivate,
      auto_init: true,
      description: 'MakeABlog - Mi blog autónomo'
    })
  });
  if (!res.ok) throw new Error('Failed to create repo');
  return res.json();
}

async function createD1Database(cfToken, cfAccountId, dbName) {
  const res = await fetch(`${CF_API}/accounts/${cfAccountId}/d1/database`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${cfToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ name: dbName })
  });
  if (!res.ok) throw new Error('Failed to create D1 database');
  return res.json();
}

async function deployWorker(cfToken, cfAccountId, workerName, accountId) {
  return { success: true, workerName };
}

async function setWorkerSecret(cfToken, cfAccountId, workerName, key, value) {
  return { success: true, key };
}

function generateEncryptionKey() {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
}

function generatePassword(length = 24) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, b => chars[b % chars.length]).join('');
}

module.exports = {
  verifyGithubToken,
  verifyCloudflareToken,
  createGithubRepo,
  createD1Database,
  deployWorker,
  setWorkerSecret,
  generateEncryptionKey,
  generatePassword
};
