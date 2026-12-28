/* eslint-disable react-refresh/only-export-components -- build-time server entry, never hot-reloaded */
// Server-side entry used only at build time (scripts/prerender.mjs) to turn public pages into real HTML
// that search engines and AI crawlers can read without running JavaScript.
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import App from '../App.jsx';

export { PUBLIC_ROUTES, getRouteMeta, FAQS, SOCIAL_LINKS, SITE_URL, SITE_NAME, DEFAULT_IMAGE } from './routeMeta';

export function render(url) {
  return renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </StaticRouter>
    </StrictMode>,
  );
}
