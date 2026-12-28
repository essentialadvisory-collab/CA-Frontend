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
const {
  render, PUBLIC_ROUTES, getRouteMeta, FAQS, SOCIAL_LINKS, COMPANY, SITE_URL, SITE_NAME, DEFAULT_IMAGE,
  SERVICES, SERVICES_BY_SLUG, GUIDES, GUIDES_BY_SLUG, GUIDES_AUTHOR,
} = ssr;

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
  legalName: COMPANY.legalName,
  identifier: { '@type': 'PropertyValue', propertyID: 'CIN', value: COMPANY.cin },
  address: { '@type': 'PostalAddress', ...COMPANY.address },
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
        itemListElement: SERVICES.map((svc) => ({
          '@type': 'Offer',
          itemOffered: { '@type': 'Service', name: svc.name, description: svc.description, url: `${SITE_URL}/services/${svc.slug}` },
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
    const crumbs = [{ name: 'Home', item: `${SITE_URL}/` }];
    const faqPage = (faqs) =>
      faqs?.length && {
        '@type': 'FAQPage',
        '@id': `${meta.canonical}#faq`,
        mainEntity: faqs.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      };

    if (meta.kind === 'service') {
      const svc = SERVICES_BY_SLUG[meta.slug];
      crumbs.push({ name: 'Services', item: `${SITE_URL}/services` }, { name: svc.name, item: meta.canonical });
      graph.push({
        '@type': 'Service',
        '@id': `${meta.canonical}#service`,
        name: svc.name,
        description: svc.description,
        serviceType: svc.name,
        url: meta.canonical,
        provider: { '@id': ORG_ID },
        areaServed: { '@type': 'Country', name: 'India' },
        audience: { '@type': 'BusinessAudience', name: 'Businesses in India' },
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: svc.name,
          itemListElement: svc.includes.map((it) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: it.title, description: it.text } })),
        },
      });
      graph.push(faqPage(svc.faqs));
    } else if (meta.kind === 'guide') {
      const g = GUIDES_BY_SLUG[meta.slug];
      crumbs.push({ name: 'Guides', item: `${SITE_URL}/guides` }, { name: g.h1, item: meta.canonical });
          graph.push({
        '@type': 'Article',
        '@id': `${meta.canonical}#article`,
        headline: g.h1,
        description: g.description,
        abstract: g.answer,
        datePublished: g.updated,
        dateModified: g.updated,
        inLanguage: 'en-IN',
        mainEntityOfPage: { '@id': `${meta.canonical}#webpage` },
        author: { '@type': 'Organization', name: GUIDES_AUTHOR, url: `${SITE_URL}/` },
        publisher: { '@id': ORG_ID },
        image: DEFAULT_IMAGE,
        about: SERVICES_BY_SLUG[g.service] ? { '@type': 'Thing', name: SERVICES_BY_SLUG[g.service].name } : undefined,
      });
      graph.push(faqPage(g.faqs));
    } else if (meta.kind === 'services-hub' || meta.kind === 'guides-hub') {
      const isServices = meta.kind === 'services-hub';
      crumbs.push({ name: isServices ? 'Services' : 'Guides', item: meta.canonical });
      page['@type'] = 'CollectionPage';
      graph.push({
        '@type': 'ItemList',
        '@id': `${meta.canonical}#list`,
        itemListElement: (isServices ? SERVICES : GUIDES).map((x, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: isServices ? x.name : x.h1,
          url: `${SITE_URL}/${isServices ? 'services' : 'guides'}/${x.slug}`,
        })),
      });
    } else {
      crumbs.push({ name: meta.title.split(' | ')[0].split(' — ')[0], item: meta.canonical });
    }
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, ...c })),
    });
  }
  return jsonLd({ '@context': 'https://schema.org', '@graph': graph.filter(Boolean) });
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

// Vercel serves each prerendered page through an explicit rewrite; a missing one would hide the page.
const vercel = JSON.parse(await readFile(join(root, 'vercel.json'), 'utf8'));
const rewritten = new Set(vercel.rewrites.map((r) => r.source));
for (const path of Object.keys(PUBLIC_ROUTES)) {
  if (path !== '/' && !rewritten.has(path)) throw new Error(`prerender: vercel.json has no rewrite for ${path}`);
}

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
    <lastmod>${m.lastmod || today}</lastmod>
    <changefreq>${m.sitemap.changefreq}</changefreq>
    <priority>${m.sitemap.priority}</priority>
  </url>`);
await writeFile(
  join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);

await rm(ssrDir, { recursive: true, force: true });
console.log(`prerendered ${rendered.length} pages: ${rendered.join(', ')}; sitemap.xml with ${urls.length} URLs`);
