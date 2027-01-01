#!/usr/bin/env node
/** axe-core scan of home + 2 key pages against local static server. */
import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFileSync, existsSync, statSync } from 'fs';
import { extname, join, normalize, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function contentType(p) {
  return ({
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
  })[extname(p)] || 'application/octet-stream';
}

const server = createServer((req, res) => {
  let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath.endsWith('/')) urlPath += 'index.html';
  const file = normalize(join(ROOT, urlPath.replace(/^\//, '')));
  if (!file.startsWith(ROOT) || !existsSync(file) || statSync(file).isDirectory()) {
    res.writeHead(404); res.end('missing'); return;
  }
  res.writeHead(200, { 'Content-Type': contentType(file) });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const { port } = server.address();
const origin = `http://127.0.0.1:${port}`;
const paths = ['/', '/privacy/', '/calculators/matrix-2x2.html'];
const browser = await chromium.launch({ headless: true });
const summary = [];
let serious = 0;
try {
  for (const path of paths) {
    const page = await browser.newPage();
    await page.goto(origin + path, { waitUntil: 'networkidle' });
    await page.addScriptTag({ content: axeSource });
    const results = await page.evaluate(async () => await axe.run(document, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
    }));
    const viol = results.violations.map((v) => ({
      id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help,
    }));
    serious += viol.filter((v) => v.impact === 'serious' || v.impact === 'critical').length;
    summary.push({ path, violations: viol, passes: results.passes.length });
    // MathML presence check on calculator page
    if (path.includes('matrix-2x2')) {
      const math = await page.evaluate(() => ({
        mathml: document.querySelectorAll('math').length,
        katex: document.querySelectorAll('.katex').length,
      }));
      summary[summary.length - 1].math = math;
    }
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(JSON.stringify({ note: 'Automated axe only; not a WCAG conformance claim.', summary }, null, 2));
if (serious > 0) {
  console.error(`a11y scan found ${serious} serious/critical violation groups`);
  process.exit(1);
}
console.error('a11y scan: no serious/critical violation groups on sampled pages');
