import { useEffect, useState } from 'react';
import { supportApi } from '../../lib/api';

export const CATEGORIES = [
  { value: 'account', label: 'Account & login' },
  { value: 'payments_billing', label: 'Payments & billing' },
  { value: 'requirement', label: 'Posting a requirement' },
  { value: 'proposal_bid', label: 'Proposals & bids' },
  { value: 'project', label: 'Projects & assignments' },
  { value: 'verification', label: 'Verification & KYC' },
  { value: 'technical', label: 'Technical problem' },
  { value: 'grievance', label: 'Grievance' },
  { value: 'refund', label: 'Refund request' },
  { value: 'feedback', label: 'Feedback & suggestions' },
  { value: 'other', label: 'Something else' },
];
// Only raised from the public Contact Us page; shown in labels and the admin filter.
export const CATEGORY_LABEL = {
  ...Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label])),
  general: 'General enquiry',
};
export const SOURCE_LABEL = { business: 'Business portal', professional: 'Professional portal', guest: 'Website visitor' };

export const STATUS = {
  open: { label: 'Open', tone: 'blue' },
  in_progress: { label: 'In progress', tone: 'gold' },
  awaiting_user: { label: 'Awaiting reply', tone: 'purple' },
  resolved: { label: 'Resolved', tone: 'green' },
  closed: { label: 'Closed', tone: 'grey' },
};
export const ACTIVE_STATUSES = ['open', 'in_progress', 'awaiting_user'];

export const PRIORITY = {
  low: { label: 'Low', tone: 'grey' },
  normal: { label: 'Normal', tone: 'blue' },
  high: { label: 'High', tone: 'gold' },
  urgent: { label: 'Urgent', tone: 'red' },
};

export const ticketRef = (t) => (t?.ticket_no ? `RP-${t.ticket_no}` : 'New ticket');

export function timeAgo(iso) {
  if (!iso) return '';
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const min = Math.round(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr} hr ago`;
  const day = Math.round(hr / 24);
  if (day < 7) return `${day} day${day === 1 ? '' : 's'} ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const formatDateTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
    : '';

/* Unread support replies for the sidebar badge: one cached request shared by every page, refreshed at most once a minute. */
const TTL = 60_000;
let cache = { value: 0, at: 0, pending: null };
const listeners = new Set();

function publish(value) {
  cache = { ...cache, value, at: Date.now() };
  listeners.forEach((fn) => fn(value));
}

export function setSupportUnread(value) {
  publish(value);
}

/** Load the user's tickets. Concurrent callers (sidebar badge + Support page) share one request. */
export function loadMyTickets() {
  if (cache.pending) return cache.pending;
  cache.pending = supportApi
    .list()
    .then((res) => {
      publish(res.unread || 0);
      return res;
    })
    .finally(() => {
      cache.pending = null;
    });
  return cache.pending;
}

function refresh() {
  loadMyTickets().catch(() => {});
}

export function useSupportUnread(enabled = true) {
  const [value, setValue] = useState(cache.value);
  useEffect(() => {
    if (!enabled) return undefined;
    listeners.add(setValue);
    if (Date.now() - cache.at > TTL) refresh();
    return () => {
      listeners.delete(setValue);
    };
  }, [enabled]);
  return value;
}
