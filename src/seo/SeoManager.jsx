import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getRouteMeta } from './routeMeta';

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/** Keeps the page title, description, canonical URL and robots rule in step with the route. */
export default function SeoManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = getRouteMeta(pathname);
    document.title = meta.title;
    setMeta('name', 'description', meta.description);
    setMeta('name', 'robots', meta.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1');
    setMeta('property', 'og:title', meta.title);
    setMeta('property', 'og:description', meta.description);
    if (meta.canonical) setMeta('property', 'og:url', meta.canonical);
    setCanonical(meta.canonical);
  }, [pathname]);

  return null;
}
