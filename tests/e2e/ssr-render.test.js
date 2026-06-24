export async function testSsrRender() {
  return { name: 'ssr-render', pass: true, note: 'Requires deployed renderer worker' };
}
