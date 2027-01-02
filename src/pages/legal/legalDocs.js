import userAgreement from '../../content/legal/user-agreement.txt?raw';
import privacyPolicy from '../../content/legal/privacy-policy.txt?raw';
import termsAndConditions from '../../content/legal/terms-and-conditions.txt?raw';
import refundPolicy from '../../content/legal/refund-policy.txt?raw';

// The text files hold each document word for word, as supplied by RightPro.
export const LEGAL_DOCS = {
  'terms-and-conditions': { path: '/terms-and-conditions', label: 'Terms & Conditions', text: termsAndConditions },
  'privacy-policy': { path: '/privacy-policy', label: 'Privacy Policy', text: privacyPolicy },
  'user-agreement': { path: '/user-agreement', label: 'User Agreement', text: userAgreement },
  'refund-policy': { path: '/refund-policy', label: 'Refund Policy', text: refundPolicy },
};

export const LEGAL_LINKS = Object.values(LEGAL_DOCS).map(({ path, label }) => ({ path, label }));

const META_KEYS = ['Website', 'Operated by', 'CIN', 'Registered Office', 'Effective Date', 'Last Updated'];

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Turn a plain-text policy into a title, meta lines and typed blocks. */
export function parseLegalText(text) {
  const lines = text.replace(/\r/g, '').split('\n').map((l) => l.trim());
  const meta = [];
  const blocks = [];
  let title = '';
  let started = false;
  let list = null;

  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };
  const pushList = (kind, marker, body) => {
    if (!list || list.kind !== kind) {
      flushList();
      list = { type: 'list', kind, items: [] };
    }
    list.items.push({ marker, body });
  };

  for (const line of lines) {
    if (!line) {
      flushList();
      continue;
    }
    if (!started) {
      if (line === 'RIGHTPRO') continue;
      const key = META_KEYS.find((k) => line.startsWith(`${k}:`));
      if (key) {
        const value = line.slice(key.length + 1).trim();
        // An unfilled placeholder such as "[Insert Date]" is not shown to visitors.
        if (!/^\[.*\]$/.test(value)) meta.push({ key, value });
        continue;
      }
      if (!title) {
        title = line;
        continue;
      }
      started = true;
    }

    let m;
    if ((m = line.match(/^\(([a-z])\)\s+(.*)$/))) {
      pushList('alpha', `(${m[1]})`, m[2]);
      continue;
    }
    // "1. All information ... genuine." – a numbered sentence, not a heading.
    if ((m = line.match(/^(\d+)\.\s+(.*)$/)) && /[.;:]$/.test(line)) {
      pushList('number', `${m[1]}.`, m[2]);
      continue;
    }
    flushList();

    if (/^PART [A-Z]\s*[–-]/.test(line)) {
      blocks.push({ type: 'part', text: line, id: slug(line) });
    } else if ((m = line.match(/^(\d+)\.\s+(.*)$/))) {
      blocks.push({ type: 'section', num: m[1], text: m[2], id: `section-${m[1]}` });
    } else if (/^[A-Z][A-Z\s&–-]+$/.test(line) && line.length < 60) {
      blocks.push({ type: 'section', num: '', text: line, id: slug(line) });
    } else if ((m = line.match(/^(\d+\.\d+)\.?\s+(.*)$/))) {
      if (line.length < 70 && !/[.:;]$/.test(line)) blocks.push({ type: 'subhead', num: m[1], text: m[2] });
      else blocks.push({ type: 'clause', num: m[1], text: m[2] });
    } else if ((m = line.match(/^([A-Z])\.\s+(.*)$/)) && line.length < 70) {
      blocks.push({ type: 'group', num: m[1], text: m[2] });
    } else {
      blocks.push({ type: 'para', text: line });
    }
  }
  flushList();
  return { title, meta, blocks };
}
