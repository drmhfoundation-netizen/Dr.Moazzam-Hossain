-- Adds the Biography block to the homepage, directly after the gallery. Run ONCE.
insert into home_sections (key, title_bn, title_en, sort_order, visible)
values ('biography', 'জীবনী', 'Biography', 2, true)
on conflict (key) do nothing;
update home_sections set sort_order = sort_order + 1 where key not in ('gallery', 'biography') and sort_order >= 2;
