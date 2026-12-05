-- Run after 001_schema.sql.
-- Visitors may read the PDF of a PUBLISHED book (via signed URL). Unpublished PDFs stay private.
create policy "public read published book pdfs" on storage.objects for select using (
  bucket_id = 'book-pdfs' and exists (
    select 1 from public.books b where b.pdf_path = storage.objects.name
      and (b.status = 'published' or (b.status = 'scheduled' and b.publish_at <= now()))));

-- Homepage sections (gallery directly follows the hero). Editable in Admin > Homepage.
insert into home_sections (key, title_bn, title_en, sort_order) values
 ('gallery','ফটো গ্যালারি','Photo Gallery',1),
 ('books','বই ও প্রকাশনা','Books & Publications',2),
 ('institutions','প্রতিষ্ঠান','Institutions',3),
 ('foundations','ফাউন্ডেশন','Foundations',4),
 ('social','সমাজসেবা','Social Activities',5),
 ('awards','সম্মাননা ও স্বীকৃতি','Awards & Recognition',6),
 ('research','গবেষণা ও প্রবন্ধ','Research & Articles',7),
 ('news','সংবাদ ও হালনাগাদ','News & Updates',8),
 ('media','গণমাধ্যমে','In The Media',9),
 ('vision','দর্শন','Vision',10);

insert into nav_items (label_bn,label_en,target,sort_order) values
 ('হোম','Home','/',1),('জীবনী','Biography','/about',2),('ক্যারিয়ার','Career Highlights','/#career',3),
 ('বই','Books','/books',4),('প্রতিষ্ঠান','Institutions','/institutions',5),('ফাউন্ডেশন','Foundations','/foundations',6),
 ('সমাজসেবা','Social Activities','/social-activities',7),('সম্মাননা','Awards','/awards',8),
 ('গবেষণা','Research','/research',9),('সংবাদ','News','/news',10),('গণমাধ্যমে','In The Media','/media',11),
 ('গ্যালারি','Gallery','/gallery',12),('দর্শন','Vision','/vision',13),('যোগাযোগ','Contact','/contact',14);

-- Only facts supplied by the website owner.
update hero_profile set
  name_bn=null, name_en='Dr. Md. Moazzam Hossain',
  role_bn='প্রতিষ্ঠাতা চেয়ারম্যান, Narsingdi Presidency College', role_en='Founder Chairman, Narsingdi Presidency College',
  designation_bn='লেখক | গবেষক | শিক্ষাবিদ | সমাজচিন্তক | সংগঠক | পরিবেশবাদী',
  designation_en='Author | Researcher | Educator | Social Thinker | Organizer | Environmentalist',
  intro_bn='শিক্ষকতা ও লেখালেখি তাঁর পেশা।', intro_en='Teaching and writing are his profession.' where id=1;
insert into career_highlights (value,label_bn,label_en,sort_order) values
 ('20','প্রকাশিত বই','Published books',1),('200','প্রকাশিত প্রবন্ধ','Published articles',2),
 ('300+','অপ্রকাশিত পাণ্ডুলিপি','Unpublished manuscripts',3),('30','সম্মাননা','Honors and recognitions',4);
update site_settings set title_bn=null, title_en='Dr. Md. Moazzam Hossain',
  contact='{"address_professional":"Dr. MH Center, 206/27 West Brahmandi, Narsingdi Sadar, Narsingdi-1602, Bangladesh","address_present":"102, West Brahmandi, Narsingdi, Bangladesh","address_permanent":"Khainkut, Kundarpara, Shibpur, Narsingdi, Bangladesh"}'
where id=1;
insert into bio_entries (kind,year_label,title_bn,title_en,body_bn,body_en,status,sort_order) values
 ('timeline','1975','জন্ম','Born','১৮ এপ্রিল জন্ম। পিতা Md. Samsu Uddin, মাতা Khodeja Khatun।','Born 18 April. Father Md. Samsu Uddin, mother Khodeja Khatun.','published',1),
 ('timeline','1990','এসএসসি','SSC','Khainkut High School, প্রথম বিভাগ।','Khainkut High School, First Division.','published',2),
 ('timeline','1992','এইচএসসি','HSC','Narsingdi Government College, প্রথম বিভাগ।','Narsingdi Government College, First Division.','published',3);
