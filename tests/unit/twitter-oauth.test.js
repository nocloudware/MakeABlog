export async function testOAuthSignature() {
  try {
    const { encrypt } = await import('../../src/workers/lib/crypto.js');
    const { buildOAuth1Header } = await import('../../src/workers/lib/twitter.js');

    const encrypted = await encrypt(
      JSON.stringify({
        api_key: 'test_key',
        api_secret: 'test_secret',
        access_token: 'test_token',
        access_secret: 'test_token_secret'
      }),
      { ENCRYPTION_KEY: 'a'.repeat(64) }
    );

    const env = {
      ENCRYPTION_KEY: 'a'.repeat(64),
      DB: {
        prepare: () => ({
          bind: () => ({
            first: () => Promise.resolve({ encrypted_payload: encrypted })
          })
        })
      }
    };

    const header = await buildOAuth1Header('POST', 'https://api.twitter.com/2/tweets', env);
    const hasOAuth = header.startsWith('OAuth ');
    const hasSig = header.includes('oauth_signature=');
    return { name: 'twitter-oauth', pass: hasOAuth && hasSig };
  } catch (e) {
    return { name: 'twitter-oauth', pass: false, error: e.message };
  }
}

export async function testRateLimit() {
  const { RateLimitError } = await import('../../src/workers/lib/utils.js');
  const err = new RateLimitError('Twitter', 10800000);
  const pass = err.platform === 'Twitter' && err.retryAfter === 10800000;
  return { name: 'rate-limit', pass };
}
