-- Byline for news written by the editor. Run after 003.
alter table news add column if not exists author_name text default 'Dr. Md. Moazzam Hossain';
