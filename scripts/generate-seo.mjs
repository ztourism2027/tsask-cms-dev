import fs from 'fs';
import path from 'path';

const distDir = path.resolve(process.cwd(), 'dist');
if (!fs.existsSync(distDir)) {
  process.exit(0);
}

const rawOrigin = (
  process.env.APP_URL || 'https://ztourism2027.github.io/tsask-cms-dev'
)
  .trim()
  .replace(/\/+$/, '');
const rawBase = (process.env.VITE_BASE_PATH || '/tsask-cms-dev/').trim();
const normalizedBase =
  rawBase === '/' || rawBase === ''
    ? ''
    : `/${rawBase.replace(/^\/+|\/+$/g, '')}`;

// Avoid duplicating basePath if APP_URL already ends with the repository subpath
const prefix =
  normalizedBase && rawOrigin.toLowerCase().endsWith(normalizedBase.toLowerCase())
    ? rawOrigin
    : `${rawOrigin}${normalizedBase}`;

// Verified Tourism Saskatchewan (https://www.tourismsaskatchewan.com/) public indexable routes
// Strictly excludes /admin, /preview, drafts, and expired travel offers
const publicRoutes = [
  '/',
  '/blog',
  '/explore-living-skies',
  '/photo-contest',
  '/photo-contest/photo-contest-winners',
  '/videos',
  '/newsletter-signup',
  '/operator-submission',
  '/get-inspired/passion-pursuits/birding',
  '/get-inspired/passion-pursuits/dark-skies',
  '/get-inspired/passion-pursuits/indigenous-experiences',
  '/get-inspired/passion-pursuits/snowmobiling',
  '/things-to-do',
  '/things-to-do/outdoor-activities',
  '/things-to-do/outdoor-activities/biking',
  '/things-to-do/outdoor-activities/birdwatching',
  '/things-to-do/outdoor-activities/camping',
  '/things-to-do/outdoor-activities/canoe-and-paddling',
  '/things-to-do/outdoor-activities/dog-sledding',
  '/things-to-do/outdoor-activities/extreme-adventures',
  '/things-to-do/outdoor-activities/golf',
  '/things-to-do/outdoor-activities/hiking',
  '/things-to-do/outdoor-activities/horseback-riding',
  '/things-to-do/outdoor-activities/ice-skating',
  '/things-to-do/outdoor-activities/skiing-and-snowboarding',
  '/things-to-do/outdoor-activities/snowmobiling',
  '/things-to-do/outdoor-activities/snowshoeing',
  '/things-to-do/outdoor-activities/stargazing',
  '/things-to-do/outdoor-activities/water-activities',
  '/things-to-do/outdoor-activities/wildlife-viewing',
  '/things-to-do/attractions-and-sightseeing',
  '/things-to-do/attractions-and-sightseeing/games-and-recreation',
  '/things-to-do/attractions-and-sightseeing/natural-attractions',
  '/things-to-do/attractions-and-sightseeing/shopping',
  '/things-to-do/attractions-and-sightseeing/tours',
  '/things-to-do/sports',
  '/things-to-do/arts-and-heritage',
  '/things-to-do/arts-and-heritage/art-galleries',
  '/things-to-do/arts-and-heritage/museums-and-heritage-sites',
  '/things-to-do/arts-and-heritage/theatre-and-performing-arts',
  '/things-to-do/food-and-drink',
  '/things-to-do/food-and-drink/breweries-and-distilleries',
  '/things-to-do/food-and-drink/restaurants',
  '/things-to-do/spas-and-wellness',
  '/places-to-go',
  '/places-to-go/travel-zones/learn-about-travel-zones',
  '/places-to-go/travel-zones/northern-lights-and-waterways',
  '/places-to-go/travel-zones/unlimited-lakes-and-parkland',
  '/places-to-go/travel-zones/prairie-life-and-city-lights',
  '/places-to-go/travel-zones/living-skies-and-badlands',
  '/places-to-go/parks/provincial-parks',
  '/places-to-go/parks/national-parks',
  '/places-to-go/parks/regional-parks',
  '/trip-planning',
  '/trip-planning/experience-providers/accommodations',
  '/trip-planning/experience-providers/attractions',
  '/trip-planning/experience-providers/outdoor-adventure',
  '/trip-planning/experience-providers/events',
  '/trip-planning/experience-providers/camping',
  '/trip-planning/experience-providers/food-and-entertainment',
  '/trip-planning/experience-providers/golf',
  '/trip-planning/experience-providers/shopping',
  '/trip-planning/experience-providers/spas-and-wellness',
  '/trip-planning/experience-providers/tours-and-sightseeing',
  '/trip-planning/travel-offers',
  '/trip-planning/visitor-info/know-before-you-go',
  '/trip-planning/visitor-info/about-saskatchewan',
  '/trip-planning/visitor-info/accessibility',
  '/trip-planning/visitor-info/faqs',
  '/trip-planning/visitor-info/getting-here-and-around',
  '/trip-planning/visitor-info/maps-and-guides',
  '/trip-planning/visitor-info/visitor-centres',
  '/trip-planning/visitor-info/weather-and-climate',
  '/campaigns/explore-sask-winter-101',
  '/search',
  '/about-us',
  '/contact-us',
  '/terms-and-conditions',
  '/privacy-policy',
  '/accessibility',
  '/sitemap',
  '/travel-media',
  '/travel-trade',
];

const today = new Date().toISOString().slice(0, 10);

// Append all published dynamic pages, listings, events, and active travel offers from static snapshot
const snapshotPath = path.join(distDir, 'static-data', 'snapshot.json');
if (fs.existsSync(snapshotPath)) {
  try {
    const snap = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));
    for (const p of snap.pages || []) {
      if (!p?.slug) continue;
      if (p.contentType === 'article') publicRoutes.push(`/blog/${p.slug}`);
      else if (p.contentType === 'destination') publicRoutes.push(`/places-to-go/travel-zones/${p.slug}`);
      else if (p.contentType === 'campaign') publicRoutes.push(`/campaigns/${p.slug}`);
      else if (p.contentType === 'experience') publicRoutes.push(`/things-to-do/${p.slug}`);
      else publicRoutes.push(`/page/${p.slug}`);
    }
    for (const l of snap.listings || []) {
      if (l?.slug) publicRoutes.push(`/listings/${l.slug}`);
    }
    for (const e of snap.events || []) {
      if (e?.slug) publicRoutes.push(`/events/${e.slug}`);
    }
    for (const o of snap.offers || []) {
      if (o?.slug && (!o.validUntil || o.validUntil >= today)) {
        publicRoutes.push(`/travel-offers/${o.slug}`);
      }
    }
  } catch (err) {
    console.warn('Warning: could not read static-data/snapshot.json for sitemap:', err);
  }
}

function xmlEscape(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const uniqueUrls = Array.from(new Set(publicRoutes.map((r) => `${prefix}${r}`)));

const sitemapXml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...uniqueUrls.map(
    (loc) => `  <url>\n    <loc>${xmlEscape(loc)}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`
  ),
  '</urlset>',
  '',
].join('\n');

const disallowPrefix = normalizedBase || '';
const robotsTxt = [
  '# Tourism Saskatchewan — Static Build Robots Policy',
  '# Note: robots.txt is not an access control mechanism.',
  'User-agent: *',
  `Allow: ${normalizedBase || '/'}`,
  `Disallow: ${disallowPrefix}/admin`,
  `Disallow: ${disallowPrefix}/preview`,
  `Disallow: ${disallowPrefix}/api/admin`,
  '',
  `Sitemap: ${prefix}/sitemap.xml`,
  '',
].join('\n');

// Generate GitHub Pages SPA 404.html fallback (preserves nested routes & refreshes)
const pathSegmentsToKeep = normalizedBase ? normalizedBase.split('/').filter(Boolean).length : 0;
const spa404Html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="robots" content="noindex" />
    <title>Redirecting — Tourism Saskatchewan</title>
    <script>
      (function () {
        var pathSegmentsToKeep = ${pathSegmentsToKeep};
        var l = window.location;
        var baseSegments = l.pathname.split('/').slice(0, 1 + pathSegmentsToKeep).join('/');
        var restPath = l.pathname.slice(1).split('/').slice(pathSegmentsToKeep).join('/').replace(/&/g, '~and~');
        var query = l.search ? '&' + l.search.slice(1).replace(/&/g, '~and~') : '';
        var target = l.protocol + '//' + l.hostname + (l.port ? ':' + l.port : '') + baseSegments + '/?/' + restPath + query + l.hash;
        l.replace(target);
      })();
    </script>
  </head>
  <body></body>
</html>
`;

fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf8');
fs.writeFileSync(path.join(distDir, '404.html'), spa404Html, 'utf8');
fs.writeFileSync(path.join(distDir, '.nojekyll'), '', 'utf8');

console.log(
  `Generated dist/sitemap.xml (${uniqueUrls.length} URLs), dist/robots.txt, dist/404.html (segments=${pathSegmentsToKeep}), and dist/.nojekyll for ${prefix}`
);
