-- Dr. Md. Moazzam Hossain website: Supabase schema (PostgreSQL)
-- Run in Supabase SQL Editor. Not yet executed against a live project: review before use.

create extension if not exists pgcrypto;

create type content_status as enum ('draft','published','scheduled');
create type app_role as enum ('super_admin','content_manager','editor');

create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ===== Users and roles (users can never grant themselves a role) =====
create table admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role app_role not null default 'editor',
  display_name text,
  created_at timestamptz not null default now()
);
create or replace function has_role(roles app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admin_users where user_id = auth.uid() and role = any(roles)) $$;
create or replace function can_edit() returns boolean language sql stable as $$
  select has_role(array['super_admin','content_manager','editor']::app_role[]) $$;
create or replace function can_delete() returns boolean language sql stable as $$
  select has_role(array['super_admin','content_manager']::app_role[]) $$;

-- ===== Singleton content =====
create table site_settings (
  id int primary key default 1 check (id = 1),
  title_bn text, title_en text, logo_path text, favicon_path text,
  color_primary text default '#00A8FF', color_bg text default '#05080D', color_bg2 text default '#0A1220',
  font_bn text default 'Hind Siliguri', font_en text default 'Manrope',
  social jsonb not null default '{}', contact jsonb not null default '{}',
  footer_bn text, footer_en text, seo jsonb not null default '{}',
  allow_pdf_download boolean not null default false,
  updated_at timestamptz not null default now()
);
create table hero_profile (
  id int primary key default 1 check (id = 1),
  portrait_path text, portrait_pos_x numeric default 50, portrait_scale numeric default 100,
  name_bn text, name_en text, role_bn text, role_en text, designation_bn text, designation_en text,
  intro_bn text, intro_en text, hero_bg_path text, updated_at timestamptz not null default now()
);

-- ===== Ordered, toggleable lists =====
create table nav_items (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references nav_items(id) on delete cascade,
  label_bn text not null, label_en text not null, target text not null,
  visible boolean not null default true, sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table home_sections (
  id uuid primary key default gen_random_uuid(),
  key text unique not null, title_bn text, title_en text, description_bn text, description_en text,
  visible boolean not null default true, sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table career_highlights (
  id uuid primary key default gen_random_uuid(),
  value text not null, label_bn text not null, label_en text not null,
  visible boolean not null default true, sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- ===== Media library =====
create table media_files (
  id uuid primary key default gen_random_uuid(),
  bucket text not null, path text not null, mime_type text, size_bytes bigint,
  folder text, alt_bn text, alt_en text, uploaded_by uuid references auth.users(id),
  created_at timestamptz not null default now(), unique (bucket, path)
);

-- ===== Gallery =====
create table gallery_albums (
  id uuid primary key default gen_random_uuid(), slug text unique not null,
  title_bn text not null, title_en text, status content_status not null default 'draft',
  publish_at timestamptz, sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table gallery_images (
  id uuid primary key default gen_random_uuid(),
  album_id uuid references gallery_albums(id) on delete set null,
  category text, image_path text not null,
  caption_bn text, caption_en text, description_bn text, description_en text,
  featured boolean not null default false, visible boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- ===== Books =====
create table book_categories (
  id uuid primary key default gen_random_uuid(), slug text unique not null,
  name_bn text not null, name_en text, sort_order int not null default 0
);
create table books (
  id uuid primary key default gen_random_uuid(), slug text unique not null,
  title_bn text not null, title_en text,
  category_id uuid references book_categories(id) on delete set null,
  author text, publisher text, publication_year int, isbn text,
  short_desc_bn text, short_desc_en text, full_desc_bn text, full_desc_en text,
  cover_path text, pdf_path text,
  featured boolean not null default false, status content_status not null default 'draft',
  publish_at timestamptz, sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- ===== Institutions and foundations (same shape) =====
create table institutions (
  id uuid primary key default gen_random_uuid(), slug text unique not null,
  name_bn text not null, name_en text, logo_path text, cover_path text,
  established_on date, established_note text, designation_bn text, designation_en text,
  intro_bn text, intro_en text, history_bn text, history_en text,
  mission_bn text, mission_en text, vision_bn text, vision_en text,
  activities jsonb not null default '[]', achievements jsonb not null default '[]',
  location text, contact jsonb not null default '{}', links jsonb not null default '{}',
  status content_status not null default 'draft', publish_at timestamptz,
  featured boolean not null default false, sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table foundations (like institutions including all);
alter table foundations alter column id set default gen_random_uuid();
create table org_images (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid references institutions(id) on delete cascade,
  foundation_id uuid references foundations(id) on delete cascade,
  image_path text not null, caption_bn text, caption_en text, sort_order int not null default 0,
  check ((institution_id is not null)::int + (foundation_id is not null)::int = 1)
);

-- ===== Social activities, awards, news, media, research, biography =====
create table social_activities (
  id uuid primary key default gen_random_uuid(), slug text unique not null,
  title_bn text not null, title_en text, description_bn text, description_en text,
  activity_date date, location text, category text, cover_path text, gallery_paths text[] not null default '{}',
  institution_id uuid references institutions(id) on delete set null,
  foundation_id uuid references foundations(id) on delete set null,
  status content_status not null default 'draft', publish_at timestamptz, sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table awards (
  id uuid primary key default gen_random_uuid(), slug text unique not null,
  title_bn text not null, title_en text, organization text, awarded_on date,
  description_bn text, description_en text, certificate_path text, photo_paths text[] not null default '{}',
  status content_status not null default 'draft', publish_at timestamptz, sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table news (
  id uuid primary key default gen_random_uuid(), slug text unique not null,
  title_bn text not null, title_en text, body_bn text, body_en text, -- sanitized HTML from rich-text editor
  cover_path text, photo_paths text[] not null default '{}',
  category text, tags text[] not null default '{}', published_on date,
  seo_title text, seo_description text, featured boolean not null default false,
  status content_status not null default 'draft', publish_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table media_coverage (
  id uuid primary key default gen_random_uuid(), slug text unique not null,
  outlet text not null, headline text not null, published_on date, category text,
  summary_bn text, summary_en text, thumb_path text, clipping_path text, external_url text,
  status content_status not null default 'draft', publish_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table research_items (
  id uuid primary key default gen_random_uuid(), slug text unique not null,
  kind text not null check (kind in ('research','article','manuscript')),
  title_bn text not null, title_en text, description_bn text, description_en text,
  year int, venue text, file_path text, external_url text,
  status content_status not null default 'draft', publish_at timestamptz, sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table bio_entries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('biography','education','career','vision','timeline')),
  year_label text, title_bn text, title_en text, body_bn text, body_en text,
  status content_status not null default 'draft', publish_at timestamptz, sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table audit_logs (
  id bigserial primary key, user_id uuid references auth.users(id),
  action text not null, table_name text not null, record_id text, detail jsonb,
  created_at timestamptz not null default now()
);

-- ===== Indexes =====
create index on books (status, publish_at); create index on news (status, published_on desc);
create index on institutions (status, sort_order); create index on foundations (status, sort_order);
create index on gallery_images (album_id, sort_order); create index on audit_logs (created_at desc);

-- ===== updated_at triggers + audit trigger + RLS (applied in a loop) =====
create or replace function log_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into audit_logs(user_id, action, table_name, record_id, detail)
  values (auth.uid(), tg_op, tg_table_name, coalesce((to_jsonb(new)->>'id'), (to_jsonb(old)->>'id')), null);
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  -- Tables with status: public sees published rows only
  foreach t in array array['books','institutions','foundations','social_activities','awards','news','media_coverage','research_items','bio_entries','gallery_albums'] loop
    execute format('alter table %I enable row level security', t);
    execute format($p$create policy "public read published" on %I for select using (
      status = 'published' or (status = 'scheduled' and publish_at <= now()))$p$, t);
    execute format('create policy "staff read all" on %I for select to authenticated using (can_edit())', t);
    execute format('create policy "staff insert" on %I for insert to authenticated with check (can_edit())', t);
    execute format('create policy "staff update" on %I for update to authenticated using (can_edit()) with check (can_edit())', t);
    execute format('create policy "managers delete" on %I for delete to authenticated using (can_delete())', t);
  end loop;
  -- Tables with visible flag
  foreach t in array array['nav_items','home_sections','career_highlights','gallery_images'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "public read visible" on %I for select using (visible)', t);
    execute format('create policy "staff read all" on %I for select to authenticated using (can_edit())', t);
    execute format('create policy "staff insert" on %I for insert to authenticated with check (can_edit())', t);
    execute format('create policy "staff update" on %I for update to authenticated using (can_edit()) with check (can_edit())', t);
    execute format('create policy "managers delete" on %I for delete to authenticated using (can_delete())', t);
  end loop;
  -- Always-public lookup/singleton tables
  foreach t in array array['site_settings','hero_profile','book_categories','org_images'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "public read" on %I for select using (true)', t);
    execute format('create policy "staff insert" on %I for insert to authenticated with check (can_edit())', t);
    execute format('create policy "staff update" on %I for update to authenticated using (can_edit()) with check (can_edit())', t);
    execute format('create policy "managers delete" on %I for delete to authenticated using (can_delete())', t);
  end loop;
  -- updated_at + audit triggers
  foreach t in array array['books','institutions','foundations','social_activities','awards','news','media_coverage','research_items','bio_entries','gallery_albums','gallery_images','nav_items','home_sections','career_highlights','site_settings','hero_profile'] loop
    execute format('create trigger trg_upd before update on %I for each row execute function set_updated_at()', t);
  end loop;
  foreach t in array array['books','institutions','foundations','social_activities','awards','news','media_coverage','research_items','bio_entries','gallery_images'] loop
    execute format('create trigger trg_audit after insert or update or delete on %I for each row execute function log_change()', t);
  end loop;
end $$;

alter table admin_users enable row level security;
create policy "self read" on admin_users for select to authenticated using (user_id = auth.uid() or has_role(array['super_admin']::app_role[]));
create policy "super admin manages" on admin_users for all to authenticated
  using (has_role(array['super_admin']::app_role[])) with check (has_role(array['super_admin']::app_role[]));

alter table audit_logs enable row level security;
create policy "super admin reads logs" on audit_logs for select to authenticated using (has_role(array['super_admin']::app_role[]));

alter table media_files enable row level security;
create policy "staff all media" on media_files for all to authenticated using (can_edit()) with check (can_edit());

insert into site_settings (id) values (1) on conflict do nothing;
insert into hero_profile (id) values (1) on conflict do nothing;

-- ===== Storage =====
-- public-media: images (portrait, gallery, covers, logos, clippings). 10 MB, images only.
-- book-pdfs: PRIVATE. Public reader gets short-lived signed URLs (via an Edge Function) so
-- the admin's "allow download" setting can be enforced; PDFs of unpublished books stay hidden.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('public-media','public-media',true,10485760,array['image/jpeg','image/png','image/webp','image/svg+xml']),
 ('book-pdfs','book-pdfs',false,104857600,array['application/pdf'])
on conflict (id) do nothing;

create policy "public read images" on storage.objects for select using (bucket_id = 'public-media');
create policy "staff upload images" on storage.objects for insert to authenticated with check (bucket_id in ('public-media','book-pdfs') and can_edit());
create policy "staff replace files" on storage.objects for update to authenticated using (bucket_id in ('public-media','book-pdfs') and can_edit());
create policy "managers delete files" on storage.objects for delete to authenticated using (bucket_id in ('public-media','book-pdfs') and can_delete());
create policy "staff read pdfs" on storage.objects for select to authenticated using (bucket_id = 'book-pdfs' and can_edit());

-- ===== First Super Admin (run once after creating your account in Auth > Users) =====
-- insert into admin_users (user_id, role, display_name) values ('<YOUR-AUTH-USER-UUID>', 'super_admin', 'Admin');
