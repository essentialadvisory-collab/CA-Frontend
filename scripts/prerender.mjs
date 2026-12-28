// Runs after `vite build`: writes one HTML file per public page with its own title, description,
// canonical URL, structured data and the page's real content, plus sitemap.xml and the app shell
// (app.html) that every other URL falls back to.
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const ssrDir = join(root, '.prerender');

// The pages read the saved session from storage while rendering; at build time nobody is signed in.
const memoryStorage = () => {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
    clear: () => data.clear(),
  };
};
globalThis.localStorage ??= memoryStorage();
globalThis.sessionStorage ??= memoryStorage();

const ssr = await import(pathToFileURL(join(ssrDir, 'prerender-entry.js')).href);
const { render, PUBLIC_ROUTES, getRouteMeta, FAQS, SOCIAL_LINKS, SITE_URL, SITE_NAME, DEFAULT_IMAGE } = ssr;

const template = await readFile(join(dist, 'index.html'), 'utf8');

const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// JSON inside <script> must not be able to close the tag.
const jsonLd = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

const ORG_ID = `${SITE_URL}/#organization`;
const SITE_ID = `${SITE_URL}/#website`;

const organization = {
  '@type': 'Organization',
  '@id': ORG_ID,
  name: SITE_NAME,
  alternateName: 'RIGHTPRO',
  legalName: 'Business Advisory Solutions Private Limited',
  url: `${SITE_URL}/`,
  logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon-512.png`, width: 512, height: 512 },
  image: DEFAULT_IMAGE,
  slogan: 'Right Professional. Right Requirement. Right Connection.',
  sameAs: SOCIAL_LINKS.map((l) => l.sameAs || l.href),
  description:
    "India's B2B marketplace connecting businesses with experienced Chartered Accountants, Company Secretaries, lawyers and consultants.",
  areaServed: { '@type': 'Country', name: 'India' },
  knowsAbout: [
    'GST consulting', 'Income tax', 'Audit', 'Company registration', 'Company secretarial compliance',
    'Legal advisory', 'Business funding', 'HR and recruitment', 'IT services', 'Business consulting', 'Marketing',
  ],
};

const website = {
  '@type': 'WebSite',
  '@id': SITE_ID,
  url: `${SITE_URL}/`,
  name: SITE_NAME,
  alternateName: 'RIGHTPRO',
  inLanguage: 'en-IN',
  publisher: { '@id': ORG_ID },
};

const SERVICES = [
  ['Tax & GST Consulting', 'GST registration, returns and notices, income tax and audit support.'],
  ['Legal Services', 'Legal advisory, contracts and business disputes.'],
  ['Company Registration', 'Company, LLP and partnership incorporation and secretarial compliance.'],
  ['Funding & Finance', 'Business funding, loans, valuations and financial planning.'],
  ['HR & Recruitment', 'Hiring, payroll and HR policy support.'],
  ['IT & Technology', 'Software, websites and technology consulting.'],
  ['Business Consulting', 'Strategy, operations and growth advisory.'],
  ['Marketing & Branding', 'Brand, digital marketing and promotion.'],
];

function structuredData(path, meta) {
  const page = {
    '@type': 'WebPage',
    '@id': `${meta.canonical}#webpage`,
    url: meta.canonical,
    name: meta.title,
    description: meta.description,
    inLanguage: 'en-IN',
    isPartOf: { '@id': SITE_ID },
    about: { '@id': ORG_ID },
    primaryImageOfPage: { '@type': 'ImageObject', url: DEFAULT_IMAGE },
  };
  const graph = [organization, website, page];

  if (path === '/') {
    graph.push({
      '@type': 'Service',
      '@id': `${SITE_URL}/#marketplace`,
      name: 'RightPro professional services marketplace',
      serviceType: 'B2B professional services marketplace',
      provider: { '@id': ORG_ID },
      areaServed: { '@type': 'Country', name: 'India' },
      audience: { '@type': 'BusinessAudience', name: 'Businesses in India' },
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Professional services',
        itemListElement: SERVICES.map(([name, description]) => ({
          '@type': 'Offer',
          itemOffered: { '@type': 'Service', name, description },
        })),
      },
    });
    graph.push({
      '@type': 'HowTo',
      name: 'How to hire a professional on RightPro',
      step: [
        ['Post Your Requirement', 'Share your business need with key details.'],
        ['Get Matched', 'We identify suitable professionals for you.'],
        ['Compare Proposals', 'Review profiles, experience and fee proposals.'],
        ['Connect & Select', 'Discuss, clarify and choose the right professional.'],
        ['Track & Complete', 'Monitor progress, receive deliverables and give feedback.'],
      ].map(([name, text], i) => ({ '@type': 'HowToStep', position: i + 1, name, text })),
    });
    graph.push({
      '@type': 'FAQPage',
      '@id': `${SITE_URL}/#faq`,
      mainEntity: FAQS.map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    });
  } else {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: meta.title.split(' | ')[0].split(' — ')[0], item: meta.canonical },
      ],
    });
  }
  return jsonLd({ '@context': 'https://schema.org', '@graph': graph });
}

function withHead(html, meta, extraHead) {
  const replace = (pattern, value) => {
    if (!pattern.test(html)) throw new Error(`prerender: template is missing ${pattern}`);
    html = html.replace(pattern, value);
  };
  replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeText(meta.title)}</title>`);
  replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${escapeAttr(meta.description)}$2`);
  replace(/(<meta\s+name="robots"\s+content=")[^"]*(")/, `$1${meta.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1'}$2`);
  replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/, `$1${escapeAttr(meta.title)}$2`);
  replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/, `$1${escapeAttr(meta.description)}$2`);
  replace(/(<meta\s+property="og:url"\s+content=")[^"]*(")/, `$1${escapeAttr(meta.canonical || `${SITE_URL}/`)}$2`);
  replace(/(<link\s+rel="canonical"\s+href=")[^"]*("\s*\/?>)/, meta.canonical ? `$1${escapeAttr(meta.canonical)}$2` : '');
  return html.replace('</head>', `${extraHead}\n  </head>`);
}

const outFile = (path) => (path === '/' ? join(dist, 'index.html') : join(dist, `${path.slice(1)}.html`));

// Every non-public URL (dashboards, unknown links) gets the empty app shell, kept out of search results.
const shellMeta = getRouteMeta('/__app');
await writeFile(join(dist, 'app.html'), withHead(template, { ...shellMeta, canonical: null }, ''));

const rendered = [];
for (const path of Object.keys(PUBLIC_ROUTES)) {
  const meta = getRouteMeta(path);
  const body = render(path);
  if (body.length < 500) throw new Error(`prerender: ${path} rendered almost nothing (${body.length} chars)`);
  let html = withHead(template, meta, structuredData(path, meta));
  if (!html.includes('<div id="root"></div>')) throw new Error('prerender: template root not found');
  html = html.replace('<div id="root"></div>', `<div id="root"><div data-prerendered="">${body}</div></div>`);
  const file = outFile(path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
  rendered.push(`${path} (${Math.round(body.length / 1024)} KB)`);
}

const today = new Date().toISOString().slice(0, 10);
const urls = Object.entries(PUBLIC_ROUTES)
  .filter(([, m]) => m.sitemap)
  .map(([path, m]) => `  <url>
    <loc>${SITE_URL}${path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${m.sitemap.changefreq}</changefreq>
    <priority>${m.sitemap.priority}</priority>
  </url>`);
await writeFile(
  join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);

await rm(ssrDir, { recursive: true, force: true });
console.log(`prerendered ${rendered.length} pages: ${rendered.join(', ')}; sitemap.xml with ${urls.length} URLs`);
