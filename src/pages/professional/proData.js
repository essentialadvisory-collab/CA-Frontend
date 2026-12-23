import { useCallback, useEffect, useState } from 'react';
import {
  assignmentsApi,
  notificationsApi,
  plansApi,
  profilesApi,
  proposalsApi,
  requirementsApi,
} from '../../lib/api';
import { errorText } from '../business/businessData';

export { formatINR, formatBudget, formatDate, timeAgo, errorText } from '../business/businessData';

/* ---------- Loaders (cached briefly so the layout and the page share one fetch) ---------- */

const LOADERS = {
  matches: () => requirementsApi.getMatchedRequirementsForProfessional().then((r) => r.matches || []),
  proposals: () => proposalsApi.my().then((r) => r.proposals || []),
  assignments: () => assignmentsApi.my().then((r) => r.assignments || []),
  profile: () => profilesApi.getMyProfessionalProfile().then((r) => r.profile || null),
  reviews: () => assignmentsApi.reviewsReceived().then((r) => r.reviews || []),
  saved: () => requirementsApi.getSavedRequirements().then((r) => r.saved || []),
  billing: () => plansApi.billing(),
  notifications: () => notificationsApi.list().then((r) => r.notifications || []),
};

const EMPTY = {
  matches: [],
  proposals: [],
  assignments: [],
  profile: null,
  reviews: [],
  saved: [],
  billing: null,
  notifications: [],
};

const TTL_MS = 30000;
const cache = new Map();

function load(key, force) {
  const hit = cache.get(key);
  if (!force && hit && Date.now() - hit.at < TTL_MS) return hit.promise;
  const promise = LOADERS[key]();
  cache.set(key, { at: Date.now(), promise });
  promise.catch(() => cache.delete(key));
  return promise;
}

/** Forget cached data after a change (a bid placed, a project updated, …). */
export function invalidate(...keys) {
  (keys.length ? keys : [...cache.keys()]).forEach((k) => cache.delete(k));
}

/**
 * Loads the professional's data for the given keys, e.g.
 * useProData(['matches', 'proposals']). Keys that fail come back empty, and the
 * first failure is reported in `error`.
 */
export function useProData(keys) {
  const keyList = keys.join(',');
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(
    async (force = true) => {
      const list = keyList.split(',').filter(Boolean);
      const results = await Promise.allSettled(list.map((k) => load(k, force)));
      const next = {};
      let firstError = '';
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') next[list[i]] = r.value;
        else if (!firstError) firstError = errorText(r.reason, 'Some of your data could not be loaded.');
      });
      setData((prev) => ({ ...prev, ...next }));
      setError(firstError);
      setLoading(false);
    },
    [keyList]
  );

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) reload(false);
    });
    return () => {
      active = false;
    };
  }, [reload]);

  return { ...data, loading, error, reload };
}

/* ---------- Derived helpers ---------- */

export const URGENCY_LABEL = { critical: 'Immediate', urgent: 'Urgent', normal: 'Normal' };

export function urgencyLabel(u) {
  return URGENCY_LABEL[u] || 'Normal';
}

export function postedWithinDays(date, days) {
  return Boolean(date) && Date.now() - new Date(date).getTime() < days * 86400000;
}

/** A matched requirement the professional has not bid on yet. */
export const isNewOpportunity = (m) => !m.my_bid_status;

export const ACTIVE_PROJECT = ['active', 'delivered'];

export function isPremium(billing) {
  const sub = billing?.activeSubscription;
  if (!sub) return false;
  const code = String(sub.plan_code || '').toLowerCase();
  return code !== '' && code !== 'free';
}

/** The checklist behind "Profile strength". */
export function profileChecklist(profile, user) {
  const skills = Array.isArray(profile?.services_skills) ? profile.services_skills : [];
  const work = Array.isArray(profile?.work_experience) ? profile.work_experience : [];
  const docs = Array.isArray(profile?.kyc_documents) ? profile.kyc_documents : [];
  return [
    {
      label: 'Basic information',
      done: Boolean(profile?.qualification && profile?.city && profile?.experience_years != null),
      to: '/professional/profile',
    },
    {
      label: 'Services & skills',
      done: skills.length > 0 || Boolean(profile?.services_description),
      to: '/professional/services',
    },
    {
      label: 'Experience',
      done: work.length > 0 || Boolean(profile?.experience_overview),
      to: '/professional/profile',
    },
    {
      label: 'Documents',
      done: docs.length > 0 || Boolean(profile?.kyc_document_path),
      to: '/professional/profile',
    },
    {
      label: 'Profile photo',
      done: Boolean(user?.profile_photo_path),
      to: '/professional/profile',
    },
  ];
}

export function strengthLabel(pct) {
  if (pct >= 80) return 'Very good';
  if (pct >= 60) return 'Good';
  if (pct >= 40) return 'Fair';
  return 'Needs work';
}

/** Most requested skills across the professional's matched requirements. */
export function skillsInDemand(matches, limit = 8) {
  const counts = new Map();
  matches.forEach((m) => {
    const skills = Array.isArray(m.suggested_skills) ? m.suggested_skills : [];
    skills.forEach((s) => {
      const name = String(s).trim();
      if (!name) return;
      const key = name.toLowerCase();
      const cur = counts.get(key) || { name, count: 0 };
      cur.count += 1;
      counts.set(key, cur);
    });
  });
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}

export function monthKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${d.getMonth()}`;
}

/** Percentage change, or null when there is nothing to compare against. */
export function pctChange(current, previous) {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** Bids per day for the last `days` days, oldest first. */
export function bidsPerDay(proposals, days = 30) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const buckets = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    buckets.push({ date: d, count: 0 });
  }
  const start = buckets[0].date.getTime();
  proposals.forEach((p) => {
    const t = new Date(p.created_at);
    t.setHours(0, 0, 0, 0);
    const idx = Math.round((t.getTime() - start) / 86400000);
    if (idx >= 0 && idx < buckets.length) buckets[idx].count += 1;
  });
  return buckets;
}

/** Bid status colours: three validated hues plus a neutral grey for "not selected". */
export const BID_STATUS_COLORS = {
  submitted: '#257de0',
  shortlisted: '#f2a600',
  accepted: '#00b894',
  rejected: '#cbd5e1',
};


/** Save / unsave a requirement, then report the new state. Returns [savingId, toggle]. */
export function useSaveToggle(onChange) {
  const [savingId, setSavingId] = useState(null);
  const toggle = async (opp) => {
    setSavingId(opp.id);
    try {
      if (opp.is_saved) await requirementsApi.unsave(opp.id);
      else await requirementsApi.save(opp.id);
      invalidate('matches', 'saved');
      onChange?.(opp.id, !opp.is_saved);
    } catch {
      // Leave the bookmark as it was; the next load shows the true state.
    } finally {
      setSavingId(null);
    }
  };
  return [savingId, toggle];
}

