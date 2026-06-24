export async function runTests() {
  const results = [];
  results.push(await testEncryptDecrypt());
  results.push(await testSlugify());
  results.push(await testMarkdown());
  const passed = results.filter(r => r.pass).length;
  const total = results.length;
  console.log(`Tests: ${passed}/${total} passed`);
  return { passed, total, results };
}

async function testEncryptDecrypt() {
  const { encrypt, decrypt } = await import('../../src/workers/lib/crypto.js');
  const env = { ENCRYPTION_KEY: 'a'.repeat(64) };
  try {
    const plaintext = 'Hello, World!';
    const encrypted = await encrypt(plaintext, env);
    const decrypted = await decrypt(encrypted, env);
    return { name: 'encrypt/decrypt', pass: decrypted === plaintext };
  } catch (e) {
    return { name: 'encrypt/decrypt', pass: false, error: e.message };
  }
}

async function testSlugify() {
  const { slugify } = await import('../../src/workers/lib/utils.js');
  const cases = [
    { input: 'Hola Mundo', expected: 'hola-mundo' },
    { input: 'Test---Multiple', expected: 'test-multiple' }
  ];
  const allPass = cases.every(c => slugify(c.input) === c.expected);
  return { name: 'slugify', pass: allPass };
}

async function testMarkdown() {
  const { parseMarkdown } = await import('../../src/workers/lib/markdown.js');
  const md = '# Title\n\nSome **bold** text\n\n- item 1\n- item 2';
  const html = parseMarkdown(md);
  const hasH1 = html.includes('<h1>Title</h1>');
  const hasBold = html.includes('<strong>bold</strong>');
  const hasList = html.includes('<li>item 1</li>');
  return { name: 'markdown', pass: hasH1 && hasBold && hasList };
}
