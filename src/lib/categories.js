/*
 * The categories table mixes real categories with rows pasted from a services sheet:
 * headings ("RIGHTPRO – 100 Main Services…", "CATEGORY 1: …", "Level 1: …"),
 * numbered services ("1. Income Tax Return Filing") and bullet sub-services ("•\tIndividual ITR Filing").
 * These helpers turn that list into clean, grouped options for a dropdown.
 */

const SECTION_RE = /^CATEGORY\s*\d+\s*:\s*/i;
const HEADING_RE = /^(RIGHTPRO\b|Level\s*\d)/i;
const SERVICE_RE = /^\d+\s*[.)]\s*/;
const BULLET_RE = /^[•\u2022\u25CF\u25AA\-–—*]\s*/;

/** Display name without bullets, numbering or stray tabs. */
export function cleanCategoryName(name) {
  return String(name || '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(BULLET_RE, '')
    .replace(SERVICE_RE, '')
    .replace(SECTION_RE, '')
    .trim();
}

/** Headings that are not a category anyone can pick. */
export function isHeadingCategory(name) {
  const n = String(name || '').replace(/\s+/g, ' ').trim();
  return !n || SECTION_RE.test(n) || HEADING_RE.test(n);
}

/**
 * [{ label, options: [{ id, name }] }]: "Main categories" first, then one group per numbered
 * service with its sub-services. Order follows the table (by id).
 */
export function groupCategories(categories = []) {
  const main = [];
  const groups = [];
  let current = null;
  const sorted = [...categories].sort((a, b) => Number(a.id) - Number(b.id));
  for (const c of sorted) {
    const raw = String(c.name || '').replace(/\s+/g, ' ').trim();
    if (SECTION_RE.test(raw)) {
      current = null;
      continue;
    }
    if (isHeadingCategory(raw)) continue;
    if (SERVICE_RE.test(raw)) {
      const label = raw.replace(SERVICE_RE, '').trim();
      current = { label, options: [{ id: c.id, name: `${label} (all)` }] };
      groups.push(current);
      continue;
    }
    if (BULLET_RE.test(raw)) {
      const name = raw.replace(BULLET_RE, '').trim();
      (current ? current.options : main).push({ id: c.id, name });
      continue;
    }
    current = null;
    main.push({ id: c.id, name: raw });
  }
  return [{ label: 'Main categories', options: main }, ...groups].filter((g) => g.options.length > 0);
}

/** Clean name for a category id, or '' if unknown. */
export function categoryLabel(categories = [], id) {
  const c = categories.find((x) => String(x.id) === String(id));
  return c ? cleanCategoryName(c.name) : '';
}
