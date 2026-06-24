export async function testSlugify() {
  const { slugify } = await import('../../src/workers/lib/utils.js');
  const cases = [
    { input: 'Hola Mundo', expected: 'hola-mundo' },
    { input: '¿Qué tal?', expected: 'que-tal' },
    { input: 'Test---Multiple', expected: 'test-multiple' },
    { input: 'UPPERCASE', expected: 'uppercase' },
    { input: 'special!@#chars', expected: 'specialchars' },
    { input: '', expected: '' }
  ];
  const results = cases.map(c => ({ ...c, pass: slugify(c.input) === c.expected }));
  const allPass = results.every(r => r.pass);
  return { name: 'slugify', pass: allPass, details: results };
}

export async function testTruncate() {
  const { truncate } = await import('../../src/workers/lib/utils.js');
  const pass = truncate('hello world', 5) === 'he...' && truncate('hi', 5) === 'hi';
  return { name: 'truncate', pass };
}

export async function testReadingTime() {
  const { estimateReadingTime } = await import('../../src/workers/lib/utils.js');
  const text = 'word '.repeat(400).trim();
  const pass = estimateReadingTime(text) === 2;
  return { name: 'reading-time', pass };
}
