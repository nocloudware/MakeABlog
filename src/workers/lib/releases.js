import { githubRequest, getRepoInfo, getReleaseByTag } from './github.js';

export async function createRelease(env, tag, slug, articleMd, imageBlob, meta) {
  const { apiBase } = await getRepoInfo(env);

  const releaseRes = await githubRequest(env, `/repos/${env.GITHUB_USER}/${env.REPO_NAME}/releases`, {
    method: 'POST',
    body: JSON.stringify({
      tag_name: tag,
      name: `Post: ${slug}`,
      body: `Published: ${slug}`,
      draft: false,
      prerelease: false
    })
  });
  const release = await releaseRes.json();
  const uploadBase = release.upload_url.replace('{?name,label}', '');

  const assets = [];

  const articleB64 = btoa(unescape(encodeURIComponent(articleMd)));
  const articleRes = await fetch(`${uploadBase}?name=article.md&label=Article`, {
    method: 'POST',
    headers: {
      'Authorization': `token ${env.GITHUB_TOKEN}`,
      'Content-Type': 'application/octet-stream',
      'User-Agent': 'MakeABlog/1.0'
    },
    body: Uint8Array.from(atob(articleB64), c => c.charCodeAt(0))
  });
  const articleData = await articleRes.json();
  assets.push({ name: 'article.md', url: articleData.browser_download_url });

  if (imageBlob) {
    const imgRes = await fetch(`${uploadBase}?name=featured.webp&label=Featured%20Image`, {
      method: 'POST',
      headers: {
        'Authorization': `token ${env.GITHUB_TOKEN}`,
        'Content-Type': 'image/webp',
        'User-Agent': 'MakeABlog/1.0'
      },
      body: imageBlob
    });
    const imgData = await imgRes.json();
    assets.push({ name: 'featured.webp', url: imgData.browser_download_url });
  }

  const metaB64 = btoa(unescape(encodeURIComponent(JSON.stringify(meta, null, 2))));
  const metaRes = await fetch(`${uploadBase}?name=meta.json&label=Metadata`, {
    method: 'POST',
    headers: {
      'Authorization': `token ${env.GITHUB_TOKEN}`,
      'Content-Type': 'application/octet-stream',
      'User-Agent': 'MakeABlog/1.0'
    },
    body: Uint8Array.from(atob(metaB64), c => c.charCodeAt(0))
  });
  const metaData = await metaRes.json();
  assets.push({ name: 'meta.json', url: metaData.browser_download_url });

  return {
    releaseId: String(release.id),
    releaseTag: release.tag_name,
    releaseUrl: release.html_url,
    assets
  };
}

export async function getArticleUrl(env, releaseId) {
  const res = await githubRequest(env, `/repos/${env.GITHUB_USER}/${env.REPO_NAME}/releases/${releaseId}/assets`);
  const assets = await res.json();
  const article = assets.find(a => a.name === 'article.md');
  return article?.browser_download_url || null;
}

export async function getImageUrl(env, releaseId) {
  const res = await githubRequest(env, `/repos/${env.GITHUB_USER}/${env.REPO_NAME}/releases/${releaseId}/assets`);
  const assets = await res.json();
  const img = assets.find(a => a.name === 'featured.webp');
  return img?.browser_download_url || null;
}

export async function getMetaUrl(env, releaseId) {
  const res = await githubRequest(env, `/repos/${env.GITHUB_USER}/${env.REPO_NAME}/releases/${releaseId}/assets`);
  const assets = await res.json();
  const meta = assets.find(a => a.name === 'meta.json');
  return meta?.browser_download_url || null;
}
