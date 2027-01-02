// One source of truth for page titles, descriptions and indexing rules.
// Used by the browser (SeoManager) and by the build-time prerender (scripts/prerender.mjs).
import { SERVICES } from '../content/services';
import { GUIDES } from '../content/guides';

export const SITE_URL = 'https://www.rightpro.co';
export const SITE_NAME = 'RightPro';
export const DEFAULT_IMAGE = `${SITE_URL}/og-image.png`;

const DEFAULT_DESCRIPTION =
  "RightPro is India's B2B marketplace for experienced professionals. Post a business requirement and compare proposals from Chartered Accountants, Company Secretaries, lawyers and consultants.";

// Public pages: prerendered at build time and listed in the sitemap when `sitemap` is set.
export const PUBLIC_ROUTES = {
  '/': {
    title: 'RightPro — Hire CAs, CSs, Lawyers & Consultants in India',
    description: DEFAULT_DESCRIPTION,
    sitemap: { priority: '1.0', changefreq: 'weekly' },
  },
  '/post-requirement': {
    title: 'Post a Business Requirement — Get Proposals from Experts | RightPro',
    description:
      'Describe what your business needs — GST, tax, audit, company registration, legal, funding, HR, IT or marketing — and receive proposals from experienced professionals on RightPro.',
    sitemap: { priority: '0.9', changefreq: 'monthly' },
  },
  '/join-professional': {
    title: 'Join as a Professional — CA, CS, Lawyer, Consultant | RightPro',
    description:
      'Chartered Accountants, Company Secretaries, lawyers and consultants: create your RightPro profile, get matched with relevant business requirements and grow your practice.',
    sitemap: { priority: '0.9', changefreq: 'monthly' },
  },
  '/login/business': {
    title: 'Business Sign In | RightPro',
    description: 'Sign in or create a RightPro business account to post requirements, compare proposals and manage engagements.',
    sitemap: { priority: '0.5', changefreq: 'yearly' },
  },
  '/login/professional': {
    title: 'Professional Sign In | RightPro',
    description: 'Sign in or create a RightPro professional account to find business requirements and submit proposals.',
    sitemap: { priority: '0.5', changefreq: 'yearly' },
  },
  '/login': {
    title: 'Sign In | RightPro',
    description: 'Sign in to RightPro as a business or as a professional.',
    canonical: '/login/business',
  },
  '/terms-and-conditions': {
    title: 'Terms & Conditions | RightPro',
    description: 'The terms and conditions for using the RightPro B2B professional services marketplace.',
    sitemap: { priority: '0.3', changefreq: 'yearly' },
  },
  '/privacy-policy': {
    title: 'Privacy Policy | RightPro',
    description: 'How RightPro collects, uses, stores and protects personal and business information.',
    sitemap: { priority: '0.3', changefreq: 'yearly' },
  },
  '/refund-policy': {
    title: 'Refund & Cancellation Policy | RightPro',
    description: 'How cancellations and refunds work for RightPro memberships, platform fees and Credit Points, and how to request a refund.',
    sitemap: { priority: '0.3', changefreq: 'yearly' },
  },
  '/about': {
    kind: 'about',
    title: 'About RIGHTPRO — Connecting Businesses with the Right Professional Expertise',
    description:
      "RIGHTPRO is India's B2B marketplace connecting businesses with qualified professionals, consultants and service providers. Our purpose, how it works, our network, vision and mission.",
    sitemap: { priority: '0.7', changefreq: 'monthly' },
  },
  '/contact': {
    kind: 'contact',
    title: 'Contact RightPro — Raise a Support Ticket | RightPro',
    description:
      'Contact the RightPro team: raise a ticket for a general enquiry, grievance or refund request and get a confirmation with your ticket number by email.',
    sitemap: { priority: '0.6', changefreq: 'yearly' },
  },
  '/grievance-redressal': {
    kind: 'contact',
    title: 'Grievance Redressal | RightPro',
    description:
      'Raise a grievance about your RightPro account, payments, a professional or the platform. Every grievance gets a ticket number by email and is reviewed by our team.',
    sitemap: { priority: '0.4', changefreq: 'yearly' },
  },
  '/user-agreement': {
    title: 'User Agreement | RightPro',
    description: 'The agreement between RightPro and the businesses and professionals who use the platform.',
    sitemap: { priority: '0.3', changefreq: 'yearly' },
  },
};

PUBLIC_ROUTES['/services'] = {
  kind: 'services-hub',
  title: 'Business Services — CA, CS, Legal, Tax & More | RightPro',
  description:
    'Explore the professional services businesses hire on RightPro: tax and GST, legal, company registration, funding, HR, IT, consulting and marketing. Post a requirement and compare proposals.',
  sitemap: { priority: '0.9', changefreq: 'monthly' },
};
for (const service of SERVICES) {
  PUBLIC_ROUTES[`/services/${service.slug}`] = {
    kind: 'service',
    slug: service.slug,
    title: service.title,
    description: service.description,
    sitemap: { priority: '0.8', changefreq: 'monthly' },
  };
}
PUBLIC_ROUTES['/guides'] = {
  kind: 'guides-hub',
  title: 'Business Compliance Guides for India | RightPro',
  description:
    'Plain-English guides for Indian businesses on GST notices and registration, company and LLP registration, annual ROC compliance and choosing the right CA.',
  sitemap: { priority: '0.8', changefreq: 'weekly' },
};
for (const guide of GUIDES) {
  PUBLIC_ROUTES[`/guides/${guide.slug}`] = {
    kind: 'guide',
    slug: guide.slug,
    title: guide.title,
    description: guide.description,
    lastmod: guide.updated,
    sitemap: { priority: '0.7', changefreq: 'monthly' },
  };
}

const PRIVATE_META = {
  title: 'RightPro',
  description: DEFAULT_DESCRIPTION,
  noindex: true,
};

export function getRouteMeta(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const meta = PUBLIC_ROUTES[path];
  if (!meta) return { ...PRIVATE_META, path, canonical: null };
  return { ...meta, path, canonical: `${SITE_URL}${meta.canonical || (path === '/' ? '/' : path)}` };
}

// Shown on the home page (FAQ section) and in its FAQPage structured data — keep them in sync by using this list.
export const FAQS = [
  {
    q: 'What is RightPro?',
    a: "RIGHTPRO is India's B2B marketplace connecting businesses with experienced professionals and industry experts. Businesses can post their requirements, receive proposals from relevant professionals, compare expertise and offerings, and choose the right professional for their business needs.",
  },
  {
    q: 'How do I hire professionals on RightPro?',
    a: 'Post your requirement with the key details, receive proposals from matched professionals, compare their profiles, experience and fees, discuss and clarify, then select one. You can track the work, receive deliverables and leave feedback on RightPro.',
  },
  {
    q: 'Which services can I find on RightPro?',
    a: 'Tax and GST consulting, legal services, company registration, funding and finance, HR and recruitment, IT and technology, business consulting, and marketing and branding — for example GST notices, audits, company incorporation and legal advisory.',
  },
  {
    q: 'How do professionals join RightPro?',
    a: 'Professionals join as a Service Provider, create a profile with their services and experience, get matched with relevant business requirements and submit proposals to win work.',
  },
  {
    q: 'Can I compare proposals before choosing a professional?',
    a: 'Yes. One requirement can receive proposals from several experienced professionals. You see each profile, approach and fee side by side and can ask questions before you hire.',
  },
  {
    q: 'Is my information secure on RightPro?',
    a: 'Communication and documents stay within the platform, accounts are protected by strong passwords, automatic lock-out after repeated wrong attempts and optional two-step sign-in codes sent by email.',
  },
];

// Official RightPro profiles: shown in the footer and published as `sameAs` in structured data.
export const SOCIAL_LINKS = [
  { id: 'linkedin', label: 'RightPro on LinkedIn', href: 'https://www.linkedin.com/company/rightpro-b2b/' },
  { id: 'facebook', label: 'RightPro on Facebook', href: 'https://www.facebook.com/people/Rightpro/61598280595836/' },
  { id: 'youtube', label: 'RightPro on YouTube', href: 'https://www.youtube.com/@RIGHTPRO-B2B' },
  {
    id: 'google',
    label: 'RightPro on Google',
    href: 'https://share.google/EUtAXSAfOdZnhnFbr',
    sameAs: 'https://www.google.com/search?kgmid=/g/11p82lv8pc',
  },
];

// Company details as published in the legal documents (registered address and CIN are not shown on the site).
export const COMPANY = {
  legalName: 'Essential Advisory Services Private Limited',
};
