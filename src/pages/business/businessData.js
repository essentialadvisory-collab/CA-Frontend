import { useCallback, useEffect, useState } from 'react';
import { ApiClientError, assignmentsApi, proposalsApi, requirementsApi } from '../../lib/api';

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

/**
 * Loads what a business needs across the portal: its requirements, every bid
 * received, and its engagements (hired professionals).
 */
export function useBusinessData({ requirements = true, proposals = true, assignments = true } = {}) {
  const [data, setData] = useState({ requirements: [], proposals: [], assignments: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setError('');
    try {
      const [r, p, a] = await Promise.all([
        requirements ? requirementsApi.getMyBusinessRequirements() : null,
        proposals ? proposalsApi.receivedForBusiness().catch(() => ({ proposals: [] })) : null,
        assignments ? assignmentsApi.my().catch(() => ({ assignments: [] })) : null,
      ]);
      setData({
        requirements: r?.requirements || [],
        proposals: p?.proposals || [],
        assignments: a?.assignments || [],
      });
    } catch (err) {
      setError(errorText(err, 'Unable to load your hiring data.'));
    } finally {
      setLoading(false);
    }
  }, [requirements, proposals, assignments]);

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
