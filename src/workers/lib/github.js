const GITHUB_API = 'https://api.github.com';

function headers(env) {
  return {
    'Authorization': `token ${env.GITHUB_TOKEN}`,
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'MakeABlog/1.0'
  };
}

export async function githubRequest(env, path, opts = {}) {
  const res = await fetch(`${GITHUB_API}${path}`, {
    ...opts,
    headers: { ...headers(env), ...opts.headers }
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub ${res.status}: ${body}`);
  }
  return res;
}

export async function getRepoInfo(env) {
  return {
    user: env.GITHUB_USER,
    repo: env.REPO_NAME,
    apiBase: `${GITHUB_API}/repos/${env.GITHUB_USER}/${env.REPO_NAME}`
  };
}

export async function getFileContent(env, path) {
  const { apiBase } = await getRepoInfo(env);
  const res = await githubRequest(env, `/repos/${env.GITHUB_USER}/${env.REPO_NAME}/contents/${path}`);
  const data = await res.json();
  return atob(data.content);
}

export async function getReleaseByTag(env, tag) {
  try {
    const res = await githubRequest(env, `/repos/${env.GITHUB_USER}/${env.REPO_NAME}/releases/tags/${tag}`);
    return await res.json();
  } catch {
    return null;
  }
}

export async function listReleaseAssets(env, releaseId) {
  const res = await githubRequest(env, `/repos/${env.GITHUB_USER}/${env.REPO_NAME}/releases/${releaseId}/assets`);
  return res.json();
}
