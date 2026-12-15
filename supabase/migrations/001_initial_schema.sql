-- Tourism Saskatchewan Enterprise CMS — Isolated Supabase Test Schema & RLS Policies
-- Apply ONLY to an approved isolated test Supabase project after architecture & residency review.
-- Never connect to production Tourism Saskatchewan infrastructure without authorization.

create extension if not exists "pgcrypto";

-- 1. Editorial User Profiles & Roles (linked to Supabase Auth users)
create table if not exists public.cms_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null,
  role text not null check (role in ('administrator', 'editor', 'reviewer', 'author')),
  created_at timestamptz not null default now()
);

create or replace function public.cms_user_role()
returns text
language sql
stable
security definer
as $$
  select role from public.cms_profiles where id = auth.uid();
$$;

-- 2. Editorial Pages, Travel Zones, Sask Stories & Campaigns
create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  content_type text not null check (content_type in ('destination', 'article', 'experience', 'campaign', 'page')),
  region text not null default '',
  category text not null default '',
  excerpt text not null default '',
  body_html text not null default '',
  hero_image_url text not null default '',
  hero_image_alt text not null default '',
  sections jsonb not null default '[]'::jsonb,
  seo_title text not null default '',
  seo_description text not null default '',
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved', 'scheduled', 'published', 'archived')),
  review_note text,
  scheduled_publish_at timestamptz,
  published_at timestamptz,
  author_id uuid not null references public.cms_profiles(id),
  updated_by uuid not null references public.cms_profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_content_items_status on public.content_items(status);
create index if not exists idx_content_items_type on public.content_items(content_type);
create index if not exists idx_content_items_scheduled on public.content_items(scheduled_publish_at) where status = 'scheduled';

-- 3. Immutable Page Revision Snapshots
create table if not exists public.content_revisions (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.content_items(id) on delete cascade,
  version_number integer not null,
  title text not null,
  slug text not null,
  excerpt text not null default '',
  body_html text not null default '',
  hero_image_url text not null default '',
  hero_image_alt text not null default '',
  sections jsonb not null default '[]'::jsonb,
  seo_title text not null default '',
  seo_description text not null default '',
  status_at_save text not null,
  change_summary text not null default '',
  created_by uuid not null references public.cms_profiles(id),
  created_at timestamptz not null default now(),
  unique (content_id, version_number)
);

-- 4. Business & Tourism Operator Listings (9 Experience Provider Categories)
create table if not exists public.business_listings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  listing_type text not null check (
    listing_type in (
      'accommodations', 'attractions', 'outdoor-adventure', 'camping',
      'food-and-entertainment', 'golf', 'shopping', 'spas-and-wellness', 'tours-and-sightseeing'
    )
  ),
  subcategories jsonb not null default '[]'::jsonb,
  travel_zone text not null check (
    travel_zone in (
      'living-skies-and-badlands', 'northern-lights-and-waterways',
      'prairie-life-and-city-lights', 'unlimited-lakes-and-parkland'
    )
  ),
  community text not null default '',
  short_description text not null default '',
  full_description_html text not null default '',
  primary_image_url text not null default '',
  primary_image_alt text not null default '',
  gallery jsonb not null default '[]'::jsonb,
  address text not null default '',
  postal_code text not null default '',
  latitude double precision,
  longitude double precision,
  phone text not null default '',
  email text not null default '',
  website_url text not null default '',
  social_links jsonb not null default '{}'::jsonb,
  seasonal_availability text not null default '',
  opening_hours text not null default '',
  amenities jsonb not null default '[]'::jsonb,
  activities jsonb not null default '[]'::jsonb,
  accessibility_info text not null default '',
  seo_title text not null default '',
  seo_description text not null default '',
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved', 'scheduled', 'published', 'archived')),
  review_note text,
  scheduled_publish_at timestamptz,
  published_at timestamptz,
  author_id uuid not null references public.cms_profiles(id),
  updated_by uuid not null references public.cms_profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_listings_status_type on public.business_listings(status, listing_type);
create index if not exists idx_listings_zone on public.business_listings(travel_zone);

-- 5. Business Listing Revisions
create table if not exists public.listing_revisions (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.business_listings(id) on delete cascade,
  version_number integer not null,
  name text not null,
  slug text not null,
  snapshot jsonb not null,
  status_at_save text not null,
  change_summary text not null default '',
  created_by uuid not null references public.cms_profiles(id),
  created_at timestamptz not null default now(),
  unique (listing_id, version_number)
);

-- 6. Event Listings
create table if not exists public.event_listings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null default 'Festival & Culture',
  travel_zone text not null check (
    travel_zone in (
      'living-skies-and-badlands', 'northern-lights-and-waterways',
      'prairie-life-and-city-lights', 'unlimited-lakes-and-parkland'
    )
  ),
  community text not null default '',
  venue_name text not null default '',
  address text not null default '',
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  start_time text not null default '',
  end_time text not null default '',
  recurrence_info text not null default '',
  short_description text not null default '',
  full_description_html text not null default '',
  primary_image_url text not null default '',
  primary_image_alt text not null default '',
  external_event_url text not null default '',
  ticket_url text not null default '',
  organizer_name text not null default '',
  related_listing_id uuid references public.business_listings(id) on delete set null,
  seo_title text not null default '',
  seo_description text not null default '',
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved', 'scheduled', 'published', 'archived')),
  review_note text,
  scheduled_publish_at timestamptz,
  published_at timestamptz,
  author_id uuid not null references public.cms_profiles(id),
  updated_by uuid not null references public.cms_profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_events_status_dates on public.event_listings(status, start_date, end_date);

-- 7. Travel Offers (With Strict Public Expiry Enforcement via RLS)
create table if not exists public.travel_offers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  offer_category text not null default 'Stay & Explore',
  travel_zone text not null check (
    travel_zone in (
      'living-skies-and-badlands', 'northern-lights-and-waterways',
      'prairie-life-and-city-lights', 'unlimited-lakes-and-parkland'
    )
  ),
  short_description text not null default '',
  full_description_html text not null default '',
  eligibility text not null default '',
  price_or_savings text not null default '',
  valid_from date not null,
  valid_until date not null check (valid_until >= valid_from),
  promo_image_url text not null default '',
  promo_image_alt text not null default '',
  booking_url text not null default '',
  operator_listing_id uuid references public.business_listings(id) on delete set null,
  operator_name text not null default '',
  seo_title text not null default '',
  seo_description text not null default '',
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved', 'scheduled', 'published', 'archived')),
  review_note text,
  scheduled_publish_at timestamptz,
  published_at timestamptz,
  author_id uuid not null references public.cms_profiles(id),
  updated_by uuid not null references public.cms_profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_offers_status_valid on public.travel_offers(status, valid_until);

-- 8. Media Library Metadata
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  original_name text not null,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  alt_text text not null check (char_length(alt_text) >= 4),
  caption text not null default '',
  category text not null default 'Uploads',
  uploaded_by uuid not null references public.cms_profiles(id),
  created_at timestamptz not null default now()
);

-- 9. Append-Only Audit Log
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.cms_profiles(id),
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  details text not null default '',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ---------------------------------------------------------------------------
alter table public.cms_profiles enable row level security;
alter table public.content_items enable row level security;
alter table public.content_revisions enable row level security;
alter table public.business_listings enable row level security;
alter table public.listing_revisions enable row level security;
alter table public.event_listings enable row level security;
alter table public.travel_offers enable row level security;
alter table public.media_assets enable row level security;
alter table public.audit_logs enable row level security;

-- Public anonymous policies (strictly published & non-expired only)
create policy "public_read_published_content"
  on public.content_items for select to anon
  using (status = 'published');

create policy "public_read_published_listings"
  on public.business_listings for select to anon
  using (status = 'published');

create policy "public_read_published_events"
  on public.event_listings for select to anon
  using (status = 'published');

create policy "public_read_active_offers"
  on public.travel_offers for select to anon
  using (status = 'published' and valid_until >= current_date);

-- Authenticated CMS read access
create policy "cms_read_all_content"
  on public.content_items for select to authenticated
  using (public.cms_user_role() in ('administrator', 'editor', 'reviewer', 'author'));

create policy "cms_read_all_listings"
  on public.business_listings for select to authenticated
  using (public.cms_user_role() in ('administrator', 'editor', 'reviewer', 'author'));

create policy "cms_read_all_events"
  on public.event_listings for select to authenticated
  using (public.cms_user_role() in ('administrator', 'editor', 'reviewer', 'author'));

create policy "cms_read_all_offers"
  on public.travel_offers for select to authenticated
  using (public.cms_user_role() in ('administrator', 'editor', 'reviewer', 'author'));

-- Role-bounded write access (Administrators full access; Editors/Reviewers/Authors scoped)
create policy "cms_admin_manage_content"
  on public.content_items for all to authenticated
  using (public.cms_user_role() = 'administrator')
  with check (public.cms_user_role() = 'administrator');

create policy "cms_admin_manage_listings"
  on public.business_listings for all to authenticated
  using (public.cms_user_role() = 'administrator')
  with check (public.cms_user_role() = 'administrator');

create policy "cms_admin_manage_events"
  on public.event_listings for all to authenticated
  using (public.cms_user_role() = 'administrator')
  with check (public.cms_user_role() = 'administrator');

create policy "cms_admin_manage_offers"
  on public.travel_offers for all to authenticated
  using (public.cms_user_role() = 'administrator')
  with check (public.cms_user_role() = 'administrator');

-- Append-only Audit Logs & Revisions
create policy "cms_read_revisions"
  on public.content_revisions for select to authenticated
  using (public.cms_user_role() in ('administrator', 'editor', 'reviewer', 'author'));

create policy "cms_read_listing_revisions"
  on public.listing_revisions for select to authenticated
  using (public.cms_user_role() in ('administrator', 'editor', 'reviewer', 'author'));

create policy "cms_read_audit_logs"
  on public.audit_logs for select to authenticated
  using (public.cms_user_role() in ('administrator', 'editor', 'reviewer'));

create policy "cms_append_audit_logs"
  on public.audit_logs for insert to authenticated
  with check (public.cms_user_role() in ('administrator', 'editor', 'reviewer', 'author'));

-- Profiles
create policy "cms_read_own_profile"
  on public.cms_profiles for select to authenticated
  using (id = auth.uid() or public.cms_user_role() = 'administrator');

create policy "cms_admin_manage_profiles"
  on public.cms_profiles for all to authenticated
  using (public.cms_user_role() = 'administrator')
  with check (public.cms_user_role() = 'administrator');
