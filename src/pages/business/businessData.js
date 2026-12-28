import { useCallback, useEffect, useState } from 'react';
import { ApiClientError, assignmentsApi, getStoredToken, proposalsApi, requirementsApi } from '../../lib/api';

/** Business profile strength from the server, or null for accounts it did not score. */
export function businessStrength(user) {
  const s = user?.business_strength;
  return s && Array.isArray(s.items) ? s : null;
}

/** Open requirements past their expiry date are shown as "expired". */
export function effectiveStatus(req) {
  if (req.status === 'open' && req.expires_at && new Date(req.expires_at) < new Date()) return 'expired';
  return req.status;
}

export function daysLeft(expiresAt) {
  if (!expiresAt) return null;
  return Math.ceil((new Date(expiresAt) - new Date()) / 86400000);
}

export function formatINR(value) {
  if (value === null || value === undefined || value === '') return '—';
  return `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function formatBudget(req) {
  const { budget_min: min, budget_max: max } = req;
  if (min == null && max == null) return 'Open to quotes';
  if (max == null) return `${formatINR(min)}+`;
  if (!min) return `Up to ${formatINR(max)}`;
  return `${formatINR(min)} – ${formatINR(max)}`;
}

export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function timeAgo(value) {
  if (!value) return '';
  const mins = Math.round((Date.now() - new Date(value)) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days < 30 ? `${days}d ago` : formatDate(value);
}

export const errorText = (err, fallback) => (err instanceof ApiClientError ? err.message : fallback);

// Last loaded copy of each list, shared by every business page. A page shows it at once and
// refreshes in the background, so moving between pages never waits on a blank screen.
const memory = { owner: '', requirements: null, proposals: null, assignments: null };

/** Forget the cached lists (after sign-out or a change that the next page must not miss). */
export function clearBusinessCache() {
  memory.owner = '';
  memory.requirements = memory.proposals = memory.assignments = null;
}

function cachedFor(owner, keys) {
  if (memory.owner !== owner) return null;
  if (keys.some((k) => memory[k] === null)) return null;
  return Object.fromEntries(keys.map((k) => [k, memory[k]]));
}

/**
 * Loads what a business needs across the portal: its requirements, every bid
 * received, and its engagements (hired professionals).
 */
export function useBusinessData({ requirements = true, proposals = true, assignments = true } = {}) {
  const owner = getStoredToken() || '';
  const keys = [requirements && 'requirements', proposals && 'proposals', assignments && 'assignments'].filter(Boolean);
  const keyList = keys.join(',');
  const [data, setData] = useState(() => ({
    requirements: [],
    proposals: [],
    assignments: [],
    ...(cachedFor(owner, keys) || {}),
  }));
  const [loading, setLoading] = useState(() => !cachedFor(owner, keys));
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setError('');
    const want = keyList.split(',').filter(Boolean);
    try {
      const [r, p, a] = await Promise.all([
        want.includes('requirements') ? requirementsApi.getMyBusinessRequirements() : null,
        want.includes('proposals') ? proposalsApi.receivedForBusiness().catch(() => ({ proposals: [] })) : null,
        want.includes('assignments') ? assignmentsApi.my().catch(() => ({ assignments: [] })) : null,
      ]);
      const next = {};
      if (r) next.requirements = r.requirements || [];
      if (p) next.proposals = p.proposals || [];
      if (a) next.assignments = a.assignments || [];
      if (memory.owner !== owner) clearBusinessCache();
      memory.owner = owner;
      Object.assign(memory, next);
      setData((prev) => ({ ...prev, ...next }));
    } catch (err) {
      setError(errorText(err, 'Unable to load your hiring data.'));
    } finally {
      setLoading(false);
    }
  }, [keyList, owner]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) reload();
    });
    return () => {
      active = false;
    };
  }, [reload]);

  return { ...data, loading, error, reload };
}
