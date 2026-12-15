import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');

function fail(message) {
  console.error(`VERIFY FAILED: ${message}`);
  process.exit(1);
}

function walk(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p, exts));
    else if (!exts || exts.some((e) => entry.name.endsWith(e))) out.push(p);
  }
  return out;
}

if (!fs.existsSync(distDir)) {
  fail('dist/ directory not found. Run the build first.');
}

// 1. Required GitHub Pages artifacts
const requiredFiles = [
  'index.html',
  '404.html',
  '.nojekyll',
  'sitemap.xml',
  'robots.txt',
  'favicon.svg',
  'static-data/snapshot.json',
];
for (const rel of requiredFiles) {
  const full = path.join(distDir, rel);
  if (!fs.existsSync(full)) {
    fail(`Missing required build artifact: dist/${rel}`);
  }
}

// 2. Verify configured base path & SPA 404 segment count
const rawBase = (process.env.VITE_BASE_PATH || '/tsask-cms-dev/').trim();
const normalizedBase =
  rawBase === '/' || rawBase === '' ? '' : `/${rawBase.replace(/^\/+|\/+$/g, '')}`;
const expectedSegments = normalizedBase ? normalizedBase.split('/').filter(Boolean).length : 0;

const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const spa404Html = fs.readFileSync(path.join(distDir, '404.html'), 'utf8');
const sitemapXml = fs.readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8');
const robotsTxt = fs.readFileSync(path.join(distDir, 'robots.txt'), 'utf8');

if (normalizedBase && !indexHtml.includes(`${normalizedBase}/assets/`)) {
  fail(`dist/index.html does not reference bundled assets under ${normalizedBase}/assets/`);
}
if (normalizedBase && indexHtml.includes(`${normalizedBase}${normalizedBase}`)) {
  fail(`Duplicate base path detected in dist/index.html (${normalizedBase}${normalizedBase})`);
}
if (!spa404Html.includes(`var pathSegmentsToKeep = ${expectedSegments};`)) {
  fail(`dist/404.html does not have expected pathSegmentsToKeep = ${expectedSegments}`);
}

// 3. Protect existing live site & prevent hardcoded production domain leakage
for (const [name, content] of [
  ['dist/sitemap.xml', sitemapXml],
  ['dist/robots.txt', robotsTxt],
  ['dist/index.html', indexHtml],
]) {
  if (/googleai\.tourismsask\.com/i.test(content)) {
    fail(`${name} references protected existing live domain googleai.tourismsask.com`);
  }
}
if (sitemapXml.includes('https://www.tourismsaskatchewan.com') || robotsTxt.includes('tourismsaskatchewan.com')) {
  fail('SEO artifacts must not hardcode tourismsaskatchewan.com as the deployment host');
}
if (normalizedBase && sitemapXml.includes(`${normalizedBase}${normalizedBase}`)) {
  fail(`Duplicate base path detected in dist/sitemap.xml`);
}

// 4. Verify published-only static snapshot & zero leaked credentials or raw HTML in plain fields
const snapRaw = fs.readFileSync(path.join(distDir, 'static-data', 'snapshot.json'), 'utf8');
const snap = JSON.parse(snapRaw);
const forbiddenKeys = ['passwordHash', 'password_hash', 'sessionId', 'session_id', 'apiKey', 'secret'];
for (const k of forbiddenKeys) {
  if (snapRaw.includes(`"${k}"`)) {
    fail(`Sensitive key "${k}" found in dist/static-data/snapshot.json`);
  }
}
const nonPublished = [
  ...(snap.pages || []),
  ...(snap.listings || []),
  ...(snap.events || []),
  ...(snap.offers || []),
].filter((item) => item?.status && item.status !== 'published');
if (nonPublished.length > 0) {
  fail(`Found ${nonPublished.length} non-published items in static snapshot`);
}

const rawHtmlFields = [];
for (const p of snap.pages || []) {
  if (/<[a-z][\s\S]*?>/i.test(p.title || '') || /<[a-z][\s\S]*?>/i.test(p.excerpt || '')) {
    rawHtmlFields.push(`page:${p.slug}`);
  }
}
for (const l of snap.listings || []) {
  if (/<[a-z][\s\S]*?>/i.test(l.name || '') || /<[a-z][\s\S]*?>/i.test(l.shortDescription || '')) {
    rawHtmlFields.push(`listing:${l.slug}`);
  }
}
for (const o of snap.offers || []) {
  if (/<[a-z][\s\S]*?>/i.test(o.title || '') || /<[a-z][\s\S]*?>/i.test(o.summary || '')) {
    rawHtmlFields.push(`offer:${o.slug}`);
  }
}
if (rawHtmlFields.length > 0) {
  fail(`Raw HTML tags detected in plain-text snapshot fields: ${rawHtmlFields.slice(0, 5).join(', ')}`);
}

// 5. Case-sensitive local asset existence check across code + snapshot
const publicFiles = new Set(
  walk(path.join(rootDir, 'public')).map((p) => '/' + path.relative(path.join(rootDir, 'public'), p).replace(/\\/g, '/'))
);
const srcAssetFiles = new Set(
  walk(path.join(rootDir, 'src', 'assets')).map((p) => '/' + path.relative(rootDir, p).replace(/\\/g, '/'))
);
const allDiskAssets = new Set([...publicFiles, ...srcAssetFiles]);

const filesToScan = [
  ...walk(path.join(rootDir, 'src'), ['.ts', '.tsx']),
  ...walk(path.join(rootDir, 'server'), ['.ts']),
  path.join(rootDir, 'server.ts'),
  path.join(distDir, 'static-data', 'snapshot.json'),
].filter((f) => fs.existsSync(f));

const assetRegex =
  /\/(?:official-media|assets\/aistudio|src\/assets\/images)\/[A-Za-z0-9._%+\/-]+\.(?:png|jpe?g|webp|svg|gif)/gi;
const missingAssets = [];
let checkedRefs = 0;

for (const file of filesToScan) {
  const content = fs.readFileSync(file, 'utf8');
  const matches = content.match(assetRegex) || [];
  for (const raw of matches) {
    checkedRefs++;
    const decoded = decodeURIComponent(raw);
    if (!allDiskAssets.has(raw) && !allDiskAssets.has(decoded)) {
      missingAssets.push(`${path.relative(rootDir, file)} -> ${raw}`);
    }
  }
}
if (missingAssets.length > 0) {
  fail(`Missing or case-mismatched local assets (${missingAssets.length}): ${missingAssets.slice(0, 5).join('; ')}`);
}

const sitemapCount = (sitemapXml.match(/<loc>/g) || []).length;
console.log(
  `VERIFY PASSED: base="${normalizedBase || '/'}", segments=${expectedSegments}, sitemapUrls=${sitemapCount}, snapshot=(${snap.pages.length} pages, ${snap.listings.length} listings, ${snap.events.length} events, ${snap.offers.length} offers), assetsChecked=${checkedRefs}, missingAssets=0`
);
