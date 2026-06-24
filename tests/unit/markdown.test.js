export async function testMarkdownEdgeCases() {
  const { parseMarkdown } = await import('../../src/workers/lib/markdown.js');

  const tests = [
    { name: 'headings', md: '# H1\n## H2\n### H3', check: (h) => h.includes('<h1>') && h.includes('<h2>') && h.includes('<h3>') },
    { name: 'bold-italic', md: '***bold-italic***', check: (h) => h.includes('<strong><em>') || h.includes('<strong>') },
    { name: 'links', md: '[link](https://example.com)', check: (h) => h.includes('href="https://example.com"') },
    { name: 'code', md: '`code`', check: (h) => h.includes('<code>code</code>') },
    { name: 'hr', md: '---', check: (h) => h.includes('<hr>') },
    { name: 'xss-safety', md: '<script>alert(1)</script>', check: (h) => !h.includes('<script>') }
  ];

  const results = tests.map(t => ({ ...t, pass: t.check(parseMarkdown(t.md)) }));
  const allPass = results.every(r => r.pass);
  return { name: 'markdown-edge-cases', pass: allPass, details: results };
}
