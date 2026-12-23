-- News section schema. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- The site talks to these tables only from the server, with the service role key.
-- Row level security is on with no policies, so the public anon key cannot read or write them.

create extension if not exists pgcrypto;

create table if not exists news_articles (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  locale        text not null default 'ru',
  title         text not null,
  lead          text not null default '',
  body          jsonb not null default '[]'::jsonb,
  category      text not null,
  tags          text[] not null default '{}',
  sources       jsonb not null default '[]'::jsonb,
  image_url     text,
  image_credit  text,
  status        text not null default 'published' check (status in ('published', 'queued', 'draft', 'hidden')),
  ai_generated  boolean not null default false,
  importance    smallint not null default 3,
  story_key     text not null default '',
  verification  jsonb,
  published_at  timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- For databases created before stories were verified.
alter table news_articles add column if not exists verification jsonb;
alter table news_articles drop constraint if exists news_articles_status_check;
alter table news_articles add constraint news_articles_status_check check (status in ('published', 'queued', 'draft', 'hidden'));

create index if not exists news_articles_feed_idx on news_articles (locale, status, published_at desc);
create index if not exists news_articles_category_idx on news_articles (category, published_at desc);
create index if not exists news_articles_created_idx on news_articles (created_at desc);

create table if not exists news_comments (
  id               uuid primary key default gen_random_uuid(),
  article_id       uuid not null references news_articles (id) on delete cascade,
  parent_id        uuid references news_comments (id) on delete cascade,
  author_name      text not null,
  body             text not null,
  status           text not null default 'approved' check (status in ('approved', 'pending', 'rejected')),
  moderation_note  text,
  ip_hash          text not null,
  created_at       timestamptz not null default now()
);

create index if not exists news_comments_article_idx on news_comments (article_id, status, created_at);
create index if not exists news_comments_status_idx on news_comments (status, created_at desc);
create index if not exists news_comments_ip_idx on news_comments (ip_hash, created_at);

-- URLs of feed items already processed, so each item is handled once.
create table if not exists news_seen_items (
  url        text primary key,
  title      text,
  source_id  text,
  seen_at    timestamptz not null default now()
);

create index if not exists news_seen_items_seen_idx on news_seen_items (seen_at);

-- Log of collection runs, shown on the admin page.
create table if not exists news_runs (
  id           uuid primary key,
  started_at   timestamptz not null,
  finished_at  timestamptz not null,
  data         jsonb not null
);

alter table news_articles enable row level security;
alter table news_comments enable row level security;
alter table news_seen_items enable row level security;
alter table news_runs enable row level security;

-- Optional housekeeping (Database -> Extensions -> pg_cron), once a day:
-- select cron.schedule('news-cleanup', '17 3 * * *', $$
--   delete from news_seen_items where seen_at < now() - interval '30 days';
--   delete from news_runs where started_at < now() - interval '30 days';
-- $$);

-- Cover illustrations. Anyone may read them; only the server writes (service key).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('covers', 'covers', true, 2097152, array['image/jpeg'])
on conflict (id) do nothing;

-- Official YouTube video shown with an article: { id, title, channel }.
alter table news_articles add column if not exists video jsonb;

-- Advertising banners, managed on the admin page.
create table if not exists news_banners (
  id          uuid primary key default gen_random_uuid(),
  slot        text not null check (slot in ('top', 'feed', 'article', 'sidebar')),
  advertiser  text not null,
  link        text not null check (link like 'https://%'),
  image_url   text not null,
  active      boolean not null default true,
  starts_on   date,
  ends_on     date,
  views       bigint not null default 0,
  clicks      bigint not null default 0,
  created_at  timestamptz not null default now()
);
alter table news_banners enable row level security;

-- Adds one view or click without losing any when several arrive at once.
create or replace function count_news_banner(banner_id uuid, event text) returns void
language sql security invoker set search_path = '' as $$
  update public.news_banners
  set views = views + (event = 'view')::int, clicks = clicks + (event = 'click')::int
  where id = banner_id;
$$;
revoke execute on function count_news_banner(uuid, text) from public, anon, authenticated;
grant execute on function count_news_banner(uuid, text) to service_role;
