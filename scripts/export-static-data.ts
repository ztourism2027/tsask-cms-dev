import fs from 'fs';
import path from 'path';
import {
  db,
  getSiteConfig,
  initDatabase,
  mapPublicContentRow,
  mapPublicEventRow,
  mapPublicListingRow,
  mapPublicOfferRow,
} from '../server/db.ts';

const distDir = path.resolve(process.cwd(), 'dist');
if (!fs.existsSync(distDir)) {
  console.log('dist/ not found — skipping static data export.');
  process.exit(0);
}

initDatabase();

const siteConfig = getSiteConfig();

const pages = (
  db
    .prepare(`SELECT * FROM content_items WHERE status = 'published' ORDER BY published_at DESC, updated_at DESC`)
    .all() as Array<Record<string, unknown>>
).map(mapPublicContentRow);

const listings = (
  db
    .prepare(`SELECT * FROM business_listings WHERE status = 'published' ORDER BY name ASC`)
    .all() as Array<Record<string, unknown>>
).map(mapPublicListingRow);

const events = (
  db
    .prepare(`SELECT * FROM event_listings WHERE status = 'published' ORDER BY start_date ASC, title ASC`)
    .all() as Array<Record<string, unknown>>
).map(mapPublicEventRow);

const offers = (
  db
    .prepare(`SELECT * FROM travel_offers WHERE status = 'published' ORDER BY valid_until ASC, title ASC`)
    .all() as Array<Record<string, unknown>>
).map(mapPublicOfferRow);

const outDir = path.join(distDir, 'static-data');
fs.mkdirSync(outDir, { recursive: true });

const snapshot = {
  generatedAt: new Date().toISOString(),
  siteConfig,
  pages,
  listings,
  events,
  offers,
};

const outPath = path.join(outDir, 'snapshot.json');
fs.writeFileSync(outPath, JSON.stringify(snapshot), 'utf8');

console.log(
  `Exported static public snapshot to dist/static-data/snapshot.json (${pages.length} pages, ${listings.length} listings, ${events.length} events, ${offers.length} offers)`
);
