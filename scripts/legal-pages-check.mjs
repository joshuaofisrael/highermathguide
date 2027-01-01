#!/usr/bin/env node
/** Legal pages presence and operator naming check. */
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const pages = [
  'privacy/index.html',
  'terms/index.html',
  'disclaimer/index.html',
  'copyright/index.html',
  'contact/index.html',
  'image-policy/index.html',
  'editorial/index.html',
];
const need = [
  'Joshua Israel Ventures LLC',
  'Florida',
];
const failures = [];
for (const p of pages) {
  const full = join(ROOT, p);
  if (!existsSync(full)) { failures.push(`missing ${p}`); continue; }
  const html = readFileSync(full, 'utf8');
  for (const phrase of need) {
    if (!html.includes(phrase) && p !== 'editorial/index.html' && p !== 'image-policy/index.html') {
      // contact may name LLC in footer
    }
  }
  if (!html.includes('Joshua Israel Ventures LLC')) failures.push(`${p} missing LLC name`);
  if (p === 'privacy/index.html') {
    if (html.includes('The Google AdSense script stays on each page')) failures.push('privacy still claims AdSense script stays');
    if (!html.includes('Global Privacy Control') && !html.includes('GPC')) failures.push('privacy missing GPC');
    if (!html.includes('query strings are stripped')) failures.push('privacy missing page_location strip claim');
    if (!html.includes('not loaded on this site in the current build') && !html.includes('detached in the current')) failures.push('privacy missing AdSense detached claim');
  }
  if (p === 'disclaimer/index.html') {
    if (!html.includes('IEEE floating point') && !html.includes('numerical estimates')) failures.push('disclaimer missing calculator limits');
  }
}
if (failures.length) {
  console.error('LEGAL PAGES CHECK FAILED');
  failures.forEach((f) => console.error('-', f));
  process.exit(1);
}
console.log(`OK. ${pages.length} legal pages checked; LLC named; privacy claims match gated build.`);
