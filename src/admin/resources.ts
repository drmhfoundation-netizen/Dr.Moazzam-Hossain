export type FType = 'text' | 'textarea' | 'rich' | 'number' | 'date' | 'datetime' | 'bool' | 'select' | 'rel' | 'image' | 'images' | 'pdf' | 'json' | 'lines' | 'slug' | 'color';
export interface Field { name: string; label: string; type: FType; required?: boolean; options?: string[]; rel?: { table: string; label: string } }
export interface Resource {
  key: string; label: string; group: string; title: string; fields: Field[];
  pk?: string; status?: boolean; ordered?: boolean; singleton?: boolean; superOnly?: boolean; thumb?: string;
}

const f = (name: string, label: string, type: FType = 'text', extra: Partial<Field> = {}): Field => ({ name, label, type, ...extra });
const bi = (n: string, l: string, type: FType = 'text', req = false): Field[] => [f(n + '_bn', l + ' (বাংলা)', type, { required: req }), f(n + '_en', l + ' (English)', type)];
const bie = (n: string, l: string, type: FType = 'text'): Field[] => [f(n + '_en', l + ' (English, shown by default)', type, { required: true }), f(n + '_bn', l + ' (বাংলা, optional)', type)];
const slug = f('slug', 'Slug (URL part, Latin letters; auto if empty)', 'slug');
const stat: Field[] = [f('status', 'Status', 'select', { options: ['draft', 'published', 'scheduled'] }), f('publish_at', 'Publish at (needed for scheduled)', 'datetime')];
const feat = f('featured', 'Featured', 'bool');

export const RESOURCES: Resource[] = [
  { key: 'hero_profile', label: 'Hero / Profile', group: 'Site', title: 'name_en', singleton: true, fields: [
    f('portrait_path', 'Portrait (transparent PNG/WebP)', 'image'), f('portrait_pos_x', 'Portrait horizontal position (0-100, 50 = default)', 'number'),
    f('portrait_scale', 'Portrait size % (100 = default)', 'number'), f('hero_bg_path', 'Hero background image (optional)', 'image'),
    ...bi('name', 'Name'), ...bi('role', 'Position'), ...bi('designation', 'Designation'), ...bi('intro', 'Introduction', 'textarea')] },
  { key: 'site_settings', label: 'Website settings', group: 'Site', title: 'title_en', singleton: true, fields: [
    ...bi('title', 'Website title'), f('logo_path', 'Logo', 'image'), f('favicon_path', 'Favicon', 'image'),
    f('color_primary', 'Primary neon blue', 'color'), f('color_bg', 'Background', 'color'), f('color_bg2', 'Secondary background', 'color'),
    f('font_bn', 'Bengali font (Google Fonts name)'), f('font_en', 'English font (Google Fonts name)'),
    f('social', 'Social links (JSON, e.g. {"facebook":"https://..."})', 'json'),
    f('contact', 'Contact (JSON: phone, email, address_professional, address_present, address_permanent)', 'json'),
    ...bi('footer', 'Footer text', 'textarea'), f('seo', 'SEO defaults (JSON: description, og_image)', 'json'),
    f('allow_pdf_download', 'Allow visitors to download book PDFs', 'bool')] },
  { key: 'home_sections', label: 'Homepage sections', group: 'Site', title: 'key', ordered: true, fields: [
    f('key', 'Section key (gallery, books, institutions, foundations, social, awards, research, news, media, vision)', 'text', { required: true }),
    ...bi('title', 'Heading'), ...bi('description', 'Description', 'textarea'), f('visible', 'Visible', 'bool')] },
  { key: 'nav_items', label: 'Navigation', group: 'Site', title: 'label_en', ordered: true, fields: [
    ...bi('label', 'Label', 'text', true), f('target', 'Link (e.g. /books, /#career, https://...)', 'text', { required: true }),
    f('parent_id', 'Parent menu (for dropdown)', 'rel', { rel: { table: 'nav_items', label: 'label_en' } }), f('visible', 'Visible', 'bool')] },
  { key: 'career_highlights', label: 'Career highlights', group: 'Site', title: 'label_en', ordered: true, fields: [
    f('value', 'Value (e.g. 20 or 300+)', 'text', { required: true }), ...bi('label', 'Label', 'text', true), f('visible', 'Visible', 'bool')] },

  { key: 'gallery_images', label: 'Gallery photos', group: 'Gallery', title: 'caption_bn', ordered: true, thumb: 'image_path', fields: [
    f('image_path', 'Photo', 'image', { required: true }), f('album_id', 'Album', 'rel', { rel: { table: 'gallery_albums', label: 'title_en' } }),
    f('category', 'Category (English)'), ...bi('caption', 'Caption'), ...bi('description', 'Description', 'textarea'), feat, f('visible', 'Visible', 'bool')] },
  { key: 'gallery_albums', label: 'Gallery albums', group: 'Gallery', title: 'title_en', status: true, ordered: true, fields: [slug, ...bie('title', 'Title'), ...stat] },

  { key: 'books', label: 'Books', group: 'Library', title: 'title_bn', status: true, ordered: true, thumb: 'cover_path', fields: [
    ...bi('title', 'Title', 'text', true), slug, f('category_id', 'Category', 'rel', { rel: { table: 'book_categories', label: 'name_en' } }),
    f('author', 'Author (name in English)'), f('publisher', 'Publisher (English)'), f('publication_year', 'Publication year', 'number'), f('isbn', 'ISBN (optional)'),
    ...bi('short_desc', 'Short description', 'textarea'), ...bi('full_desc', 'Full description', 'rich'),
    f('cover_path', 'Cover image', 'image'), f('pdf_path', 'PDF file', 'pdf'), feat, ...stat] },
  { key: 'book_categories', label: 'Book categories', group: 'Library', title: 'name_en', ordered: true, fields: [slug, ...bie('name', 'Name')] },

  { key: 'institutions', label: 'Institutions', group: 'Organisations', title: 'name_en', status: true, ordered: true, thumb: 'logo_path', fields: orgFields() },
  { key: 'foundations', label: 'Foundations', group: 'Organisations', title: 'name_en', status: true, ordered: true, thumb: 'logo_path', fields: orgFields() },
  { key: 'org_images', label: 'Institution / foundation photos', group: 'Organisations', title: 'caption_bn', ordered: true, thumb: 'image_path', fields: [
    f('institution_id', 'Institution (choose one)', 'rel', { rel: { table: 'institutions', label: 'name_en' } }),
    f('foundation_id', 'Foundation (or choose one)', 'rel', { rel: { table: 'foundations', label: 'name_en' } }),
    f('image_path', 'Photo', 'image', { required: true }), ...bi('caption', 'Caption')] },

  { key: 'news', label: 'News', group: 'Stories', title: 'title_bn', status: true, thumb: 'cover_path', fields: [
    ...bi('title', 'Headline', 'text', true), slug, f('author_name', 'Written by (name in English)'), f('cover_path', 'Cover photo', 'image'), f('photo_paths', 'More photos', 'images'),
    ...bi('body', 'Article', 'rich'), f('category', 'Category (English)'), f('tags', 'Tags (one per line)', 'lines'), f('published_on', 'Publication date', 'date'),
    f('seo_title', 'SEO title'), f('seo_description', 'SEO description', 'textarea'), feat, ...stat] },
  { key: 'social_activities', label: 'Social activities', group: 'Stories', title: 'title_bn', status: true, ordered: true, thumb: 'cover_path', fields: [
    ...bi('title', 'Title', 'text', true), slug, ...bi('description', 'Description', 'textarea'), f('activity_date', 'Date', 'date'), f('location', 'Location (English)'),
    f('category', 'Category (English)'), f('cover_path', 'Cover image', 'image'), f('gallery_paths', 'Gallery images', 'images'),
    f('institution_id', 'Related institution', 'rel', { rel: { table: 'institutions', label: 'name_en' } }),
    f('foundation_id', 'Related foundation', 'rel', { rel: { table: 'foundations', label: 'name_en' } }), ...stat] },
  { key: 'awards', label: 'Awards', group: 'Stories', title: 'title_bn', status: true, ordered: true, thumb: 'certificate_path', fields: [
    ...bi('title', 'Award title', 'text', true), slug, f('organization', 'Awarding organization (English)'), f('awarded_on', 'Date', 'date'),
    ...bi('description', 'Description', 'textarea'), f('certificate_path', 'Certificate image', 'image'), f('photo_paths', 'Ceremony photos', 'images'), ...stat] },
  { key: 'media_coverage', label: 'Media archive', group: 'Stories', title: 'headline', status: true, thumb: 'thumb_path', fields: [
    f('outlet', 'Newspaper / media name (English)', 'text', { required: true }), f('headline', 'Headline', 'text', { required: true }), slug,
    f('published_on', 'Publication date', 'date'), f('category', 'Category (English)'), ...bi('summary', 'Summary', 'textarea'),
    f('thumb_path', 'Thumbnail', 'image'), f('clipping_path', 'Full clipping image', 'image'), f('external_url', 'Original article URL'), ...stat] },
  { key: 'research_items', label: 'Research & writings', group: 'Stories', title: 'title_bn', status: true, ordered: true, fields: [
    f('kind', 'Type', 'select', { options: ['research', 'article', 'manuscript'], required: true }), ...bi('title', 'Title', 'text', true), slug,
    ...bi('description', 'Description', 'textarea'), f('year', 'Year', 'number'), f('venue', 'Journal / newspaper (English)'), f('external_url', 'Link'), ...stat] },
  { key: 'bio_entries', label: 'Biography entries', group: 'Stories', title: 'title_bn', status: true, ordered: true, fields: [
    f('kind', 'Section', 'select', { options: ['biography', 'education', 'career', 'timeline', 'vision'], required: true }),
    f('year_label', 'Year (for timeline)'), ...bi('title', 'Title'), ...bi('body', 'Text', 'rich'), ...stat] },

  { key: 'admin_users', label: 'Users & roles', group: 'System', title: 'display_name', pk: 'user_id', superOnly: true, fields: [
    f('user_id', 'Auth user UUID (Supabase > Authentication > Users)', 'text', { required: true }),
    f('role', 'Role', 'select', { options: ['super_admin', 'content_manager', 'editor'], required: true }), f('display_name', 'Name')] },
];

function orgFields(): Field[] {
  return [
    ...bie('name', 'Name'), slug, f('logo_path', 'Logo', 'image'), f('cover_path', 'Cover image', 'image'),
    f('established_on', 'Established (date)', 'date'), f('established_note', 'Established (text, if exact date unknown)'),
    ...bi('designation', 'Founder / chairman designation'), ...bi('intro', 'Introduction', 'rich'), ...bi('history', 'History', 'rich'),
    ...bi('mission', 'Mission', 'rich'), ...bi('vision', 'Vision', 'rich'),
    f('activities', 'Activities (one per line)', 'lines'), f('achievements', 'Achievements (one per line)', 'lines'),
    f('location', 'Location (English)'), f('contact', 'Contact (JSON, e.g. {"phone":"..."})', 'json'),
    f('links', 'Links (JSON, e.g. {"website":"https://...","facebook":"https://..."})', 'json'),
    f('featured', 'Featured', 'bool'), ...stat,
  ];
}
