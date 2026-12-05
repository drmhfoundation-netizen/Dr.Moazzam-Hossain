export type TF = (bn?: string | null, en?: string | null) => string;

/** Public queries must ask for published rows explicitly, because a logged-in admin's RLS also returns drafts. */
export const pubFilter = (q: any) =>
  q.or(`status.eq.published,and(status.eq.scheduled,publish_at.lte.${new Date().toISOString()})`);

export const slugify = (s: string) =>
  (s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export interface Cfg {
  table: string; label: [string, string]; to: string; order: [string, boolean];
  title: (r: any, t: TF) => string;
  img: (r: any) => string | null | undefined;
  href: (r: any) => string;
  sub?: (r: any, t: TF) => string | undefined;
  desc?: (r: any, t: TF) => string | undefined;
}

export const CFG: Record<string, Cfg> = {
  books: { table: 'books', label: ['বই ও প্রকাশনা', 'Books & Publications'], to: '/books', order: ['sort_order', true],
    title: (r, t) => t(r.title_bn, r.title_en), img: r => r.cover_path, href: r => `/books/${r.slug}`,
    sub: r => [r.author, r.publication_year].filter(Boolean).join(' · '), desc: (r, t) => t(r.short_desc_bn, r.short_desc_en) },
  institutions: { table: 'institutions', label: ['প্রতিষ্ঠান', 'Institutions'], to: '/institutions', order: ['sort_order', true],
    title: (r, t) => t(r.name_bn, r.name_en), img: r => r.cover_path || r.logo_path, href: r => `/institutions/${r.slug}`,
    sub: (r, t) => t(r.designation_bn, r.designation_en), desc: (r, t) => t(r.intro_bn, r.intro_en) },
  foundations: { table: 'foundations', label: ['ফাউন্ডেশন', 'Foundations'], to: '/foundations', order: ['sort_order', true],
    title: (r, t) => t(r.name_bn, r.name_en), img: r => r.cover_path || r.logo_path, href: r => `/foundations/${r.slug}`,
    sub: (r, t) => t(r.designation_bn, r.designation_en), desc: (r, t) => t(r.intro_bn, r.intro_en) },
  news: { table: 'news', label: ['সংবাদ ও হালনাগাদ', 'News & Updates'], to: '/news', order: ['published_on', false],
    title: (r, t) => t(r.title_bn, r.title_en), img: r => r.cover_path, href: r => `/news/${r.slug}`, sub: r => r.published_on },
  social: { table: 'social_activities', label: ['সমাজসেবা', 'Social Activities'], to: '/social-activities', order: ['sort_order', true],
    title: (r, t) => t(r.title_bn, r.title_en), img: r => r.cover_path, href: () => '/social-activities',
    sub: r => [r.activity_date, r.location].filter(Boolean).join(' · '), desc: (r, t) => t(r.description_bn, r.description_en) },
  awards: { table: 'awards', label: ['সম্মাননা ও স্বীকৃতি', 'Awards & Recognition'], to: '/awards', order: ['sort_order', true],
    title: (r, t) => t(r.title_bn, r.title_en), img: r => r.certificate_path, href: () => '/awards',
    sub: r => [r.organization, r.awarded_on].filter(Boolean).join(' · '), desc: (r, t) => t(r.description_bn, r.description_en) },
  research: { table: 'research_items', label: ['গবেষণা ও প্রবন্ধ', 'Research & Articles'], to: '/research', order: ['sort_order', true],
    title: (r, t) => t(r.title_bn, r.title_en), img: () => null, href: r => r.external_url || '/research',
    sub: r => [r.kind, r.year].filter(Boolean).join(' · '), desc: (r, t) => t(r.description_bn, r.description_en) },
  media: { table: 'media_coverage', label: ['গণমাধ্যমে', 'In The Media'], to: '/media', order: ['published_on', false],
    title: r => r.headline, img: r => r.thumb_path, href: r => r.external_url || '/media',
    sub: r => [r.outlet, r.published_on].filter(Boolean).join(' · '), desc: (r, t) => t(r.summary_bn, r.summary_en) },
};
