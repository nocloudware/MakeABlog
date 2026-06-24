import { readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function runTestFile(filePath) {
  const testModule = await import(`file:///${filePath.replace(/\\/g, '/')}`);
  if (testModule.runTests) {
    return await testModule.runTests();
  }
  const results = [];
  for (const [key, value] of Object.entries(testModule)) {
    if (typeof value === 'function' && (key.startsWith('test') || key.startsWith('run'))) {
      try {
        const result = await value();
        results.push({ name: key, pass: result.pass === undefined ? true : result.pass, ...result });
      } catch (e) {
        results.push({ name: key, pass: false, error: e.message });
      }
    }
  }
  const passed = results.filter(r => r.pass).length;
  return { name: filePath.split(/[\\/]/).pop(), pass: passed === results.length, passed, total: results.length, details: results };
}

async function runAllTests() {
  const files = readdirSync(__dirname).filter(f => f.endsWith('.test.js'));
  let totalPassed = 0;
  let totalTests = 0;
  for (const file of files) {
    const filePath = join(__dirname, file);
    try {
      const result = await runTestFile(filePath);
      console.log(`[${file}] ${result.pass ? 'PASS' : 'FAIL'} (${result.passed}/${result.total})`);
      if (result.details) {
        for (const d of result.details) {
          if (!d.pass) {
            console.log(`  - ${d.name || ''}: ${d.error || 'failed'}`);
          }
        }
      }
      totalPassed += result.passed;
      totalTests += result.total;
    } catch (e) {
      console.log(`[${file}] ERROR: ${e.message}`);
    }
  }
  console.log(`\nTotal: ${totalPassed}/${totalTests} tests passed`);
  return totalPassed === totalTests;
}

runAllTests().then(success => {
  process.exit(success ? 0 : 1);
}).catch(err => {
  console.error('Test runner error:', err);
  process.exit(1);
});
