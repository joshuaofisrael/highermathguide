#!/usr/bin/env node
/**
 * Consent gate test for highermathguide.com (live + local).
 * Fresh contexts: US and EEA-like locales. Records third-party requests,
 * cookies, and localStorage before interaction, after Reject, after withdraw,
 * after Accept, and with Sec-GPC: 1. Real geo-IP cannot be simulated.
 */
import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFileSync, existsSync, statSync } from 'fs';
import { extname, join, normalize } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(fileURLToPath(import.meta.url), '..', '..');
const TRACKING = /(googletagmanager|google-analytics|pagead2|adsbygoogle|doubleclick|fundingchoices|googleads|googlesyndication|cloudflareinsights)/i;

function contentType(p) {
  return ({
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.xml': 'application/xml',
    '.txt': 'text/plain; charset=utf-8',
    '.json': 'application/json',
  })[extname(p)] || 'application/octet-stream';
}

async function localServer() {
  const server = createServer((req, res) => {
    let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    if (urlPath.endsWith('/')) urlPath += 'index.html';
    if (urlPath === '') urlPath = '/index.html';
    const file = normalize(join(ROOT, urlPath.replace(/^\//, '')));
    if (!file.startsWith(ROOT) || !existsSync(file) || statSync(file).isDirectory()) {
      res.writeHead(404); res.end('missing'); return;
    }
    res.writeHead(200, { 'Content-Type': contentType(file) });
    res.end(readFileSync(file));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  return { server, origin: `http://127.0.0.1:${port}` };
}

async function snapshot(page) {
  const cookies = await page.context().cookies();
  const localStorage = await page.evaluate(() => {
    const out = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      out[k] = localStorage.getItem(k);
    }
    return out;
  });
  return { cookies, localStorage };
}

async function runScenario({ browser, name, base, locale, timezoneId, extraHTTPHeaders, emulateGpc = false, path = '/' }) {
  const context = await browser.newContext({
    locale,
    timezoneId,
    extraHTTPHeaders,
  });
  if (emulateGpc) {
    // Sec-GPC is an HTTP signal; Chromium does not expose it as navigator.globalPrivacyControl automatically.
    await context.addInitScript(() => {
      try {
        Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', {
          configurable: true,
          get: function () { return true; },
        });
      } catch (e) {}
    });
  }
  const page = await context.newPage();
  const hits = [];
  page.on('request', (req) => {
    const u = req.url();
    if (TRACKING.test(u)) hits.push(u);
  });

  const record = async (label) => {
    const snap = await snapshot(page);
    const tracking = hits.filter((u) => TRACKING.test(u));
    return {
      label,
      trackingCount: tracking.length,
      trackingSample: [...new Set(tracking)].slice(0, 8),
      cookies: snap.cookies.map((c) => c.name),
      localStorage: snap.localStorage,
    };
  };

  hits.length = 0;
  await page.goto(base + path, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(800);
  const before = await record('before_interaction');

  // Reject
  hits.length = 0;
  const reject = page.locator('#hmg-consent button[data-consent="denied"]');
  if (await page.locator('#hmg-consent').count()) {
    await page.locator('#hmg-consent').evaluate((el) => { el.hidden = false; });
  }
  if (await reject.count()) {
    await reject.click();
    await page.waitForTimeout(800);
  }
  const afterReject = await record('after_reject');

  // Withdraw via Cookie settings then reject again
  hits.length = 0;
  const settings = page.locator('.js-cookie-settings').first();
  if (await settings.count()) {
    await settings.click();
    await page.waitForTimeout(300);
    if (await reject.count()) await reject.click();
    await page.waitForTimeout(500);
  }
  const afterWithdraw = await record('after_withdraw');

  // Accept
  hits.length = 0;
  if (await settings.count()) await settings.click();
  const accept = page.locator('#hmg-consent button[data-consent="granted"]');
  if (await accept.count()) {
    await accept.click();
    await page.waitForTimeout(1200);
  }
  const afterAccept = await record('after_accept');

  // Equal prominence check
  const equal = await page.evaluate(() => {
    const a = document.querySelector('#hmg-consent button[data-consent="granted"]');
    const r = document.querySelector('#hmg-consent button[data-consent="denied"]');
    if (!a || !r) return false;
    const as = getComputedStyle(a); const rs = getComputedStyle(r);
    return as.backgroundColor === rs.backgroundColor && as.color === rs.color;
  });

  await context.close();
  return { name, before, afterReject, afterWithdraw, afterAccept, equalAcceptReject: equal };
}

function summarize(result) {
  const bad = [];
  for (const step of ['before', 'afterReject', 'afterWithdraw']) {
    const s = result[step];
    if (s.trackingCount > 0) bad.push(`${result.name} ${s.label}: tracking ${s.trackingCount} -> ${s.trackingSample.join(' | ')}`);
  }
  if (result.afterAccept.trackingCount === 0) {
    // Accept should allow GA/CF on local branch; live may differ
  }
  if (!result.equalAcceptReject) bad.push(`${result.name}: Accept/Reject styles not equal`);
  return bad;
}

const { server, origin } = await localServer();
const browser = await chromium.launch({ headless: true });
const targets = [];
try {
  targets.push(await runScenario({
    browser, name: 'local-US', base: origin, locale: 'en-US', timezoneId: 'America/New_York', path: '/',
  }));
  targets.push(await runScenario({
    browser, name: 'local-EEA-like', base: origin, locale: 'de-DE', timezoneId: 'Europe/Berlin', path: '/',
  }));
  targets.push(await runScenario({
    browser, name: 'local-GPC', base: origin, locale: 'en-US', timezoneId: 'America/New_York',
    extraHTTPHeaders: { 'Sec-GPC': '1' }, emulateGpc: true, path: '/',
  }));
  // Live (may diverge from repo)
  targets.push(await runScenario({
    browser, name: 'live-US', base: 'https://highermathguide.com', locale: 'en-US', timezoneId: 'America/New_York', path: '/',
  }));
  targets.push(await runScenario({
    browser, name: 'live-EEA-like', base: 'https://highermathguide.com', locale: 'de-DE', timezoneId: 'Europe/Berlin', path: '/',
  }));
} finally {
  await browser.close();
  server.close();
}

const report = { note: 'Real geo-IP cannot be simulated; EEA-like uses de-DE + Europe/Berlin only.', results: targets };
console.log(JSON.stringify(report, null, 2));
const failures = targets.flatMap(summarize).filter((line) => !line.startsWith('live-'));
if (failures.length) {
  console.error('CONSENT TEST FAILURES (local branch):');
  failures.forEach((f) => console.error('-', f));
  process.exit(1);
}
console.error('Consent test: local branch targets passed conservative gate. Live differences are reported in JSON.');
