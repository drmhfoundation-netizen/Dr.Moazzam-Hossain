-- Corrects the English spelling to "Moazzam". Safe to run even if nothing needs changing. Run after 004.
alter table news alter column author_name set default 'Dr. Md. Moazzam Hossain';
update news set author_name = 'Dr. Md. Moazzam Hossain' where author_name = 'Dr. Md. Moazzem Hossain';
update hero_profile set name_en = 'Dr. Md. Moazzam Hossain' where name_en = 'Dr. Md. Moazzem Hossain';
update site_settings set title_en = 'Dr. Md. Moazzam Hossain' where title_en = 'Dr. Md. Moazzem Hossain';
