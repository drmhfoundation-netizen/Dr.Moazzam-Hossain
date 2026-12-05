-- Names of institutions, foundations, categories and albums default to English,
-- so the Bengali version of the name is optional. Run after 002.
alter table institutions alter column name_bn drop not null;
alter table foundations alter column name_bn drop not null;
alter table book_categories alter column name_bn drop not null;
alter table gallery_albums alter column title_bn drop not null;
