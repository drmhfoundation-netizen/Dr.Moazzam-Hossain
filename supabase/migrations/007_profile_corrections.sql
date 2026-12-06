-- Profile corrections taken from the printed biography page.
-- Safe to run more than once (entries are only inserted if missing). Run after 006.

-- 1. Profession wording: the printed page says "অধ্যাপনা ও লেখালেখি"
update hero_profile set
  intro_bn = 'অধ্যাপনা ও লেখালেখি তাঁর পেশা।',
  intro_en = 'Teaching and writing are his profession.'
where id = 1;

-- 2. Put the life-timeline entries back in the Timeline section
update bio_entries set kind = 'timeline' where year_label in ('1975', '1990', '1992');

-- 3. Educational qualifications
insert into bio_entries (kind, title_bn, title_en, body_bn, body_en, status, sort_order)
select 'education', 'স্কুল', 'School',
  'Khainkut High School, এসএসসি ১৯৯০ (১ম বিভাগ)।', 'Khainkut High School, SSC 1990 (First Division).', 'published', 10
where not exists (select 1 from bio_entries where kind = 'education' and title_en = 'School');

insert into bio_entries (kind, title_bn, title_en, body_bn, body_en, status, sort_order)
select 'education', 'কলেজ', 'College',
  'Narsingdi Government College, এইচএসসি ১৯৯২ (১ম বিভাগ)।', 'Narsingdi Government College, HSC 1992 (First Division).', 'published', 11
where not exists (select 1 from bio_entries where kind = 'education' and title_en = 'College');

insert into bio_entries (kind, title_bn, title_en, body_bn, body_en, status, sort_order)
select 'education', 'বিশ্ববিদ্যালয়', 'Universities',
  'National University (Government Titumir College), Uttara University, Eastern University, University of Dhaka, American World University (USA)।',
  'National University (Government Titumir College), Uttara University, Eastern University, University of Dhaka, American World University (USA).',
  'published', 12
where not exists (select 1 from bio_entries where kind = 'education' and title_en = 'Universities');

insert into bio_entries (kind, title_bn, title_en, body_bn, body_en, status, sort_order)
select 'education', 'শিক্ষাগত যোগ্যতা', 'Highest qualification', 'পিএইচডি।', 'PhD.', 'published', 13
where not exists (select 1 from bio_entries where kind = 'education' and title_en = 'Highest qualification');

-- 4. Profession and affiliations
insert into bio_entries (kind, title_bn, title_en, body_bn, body_en, status, sort_order)
select 'career', 'পেশা', 'Profession', 'অধ্যাপনা ও লেখালেখি।', 'Teaching and writing.', 'published', 20
where not exists (select 1 from bio_entries where kind = 'career' and title_en = 'Profession');

insert into bio_entries (kind, title_bn, title_en, body_bn, body_en, status, sort_order)
select 'career', 'স্বত্বাধিকারী', 'Proprietor',
  'Mahi Agro Complex, Presidency Publications।', 'Mahi Agro Complex, Presidency Publications.', 'published', 21
where not exists (select 1 from bio_entries where kind = 'career' and title_en = 'Proprietor');

-- Note: the printed page says (বেল্টা) = BELTA. The earlier brief wrote RENTTA, which was a mistake.
insert into bio_entries (kind, title_bn, title_en, body_bn, body_en, status, sort_order)
select 'career', 'লাইফ মেম্বার', 'Life member',
  'Narsingdi Diabetic Association, Shibpur Janakalyan Samity, Bangladesh English Language Teachers Association (BELTA)।',
  'Narsingdi Diabetic Association, Shibpur Janakalyan Samity, Bangladesh English Language Teachers Association (BELTA).',
  'published', 22
where not exists (select 1 from bio_entries where kind = 'career' and title_en = 'Life member');
