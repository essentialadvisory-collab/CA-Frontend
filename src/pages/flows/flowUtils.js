import { useEffect, useState } from 'react';
import { profilesApi } from '../../lib/api';

/* ---------- Draft persistence (survives the sign-up round trip) ---------- */

export function loadFlow(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveFlow(key, state) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    // storage full or disabled: the flow still works, it just won't survive a reload
  }
}

export function clearFlow(key) {
  localStorage.removeItem(key);
}

/* ---------- Data ---------- */

export function useCategories() {
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    let active = true;
    profilesApi
      .getCategories()
      .then((res) => {
        if (active) setCategories(res.categories || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  return categories;
}

/** Answer text for a question, or '' when skipped. */
export function answerText(answer) {
  if (!answer) return '';
  if (answer.choice === '__other') return answer.other.trim();
  return answer.choice || '';
}

/** Ctrl/Cmd + Enter submits, like freelancer.com's brief box. */
export function onCtrlEnter(handler) {
  return (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handler();
    }
  };
}

/** Category id the user picked, else the one matching the AI's suggested slug. */
export function resolveCategoryId(state, categories) {
  if (state.categoryId) return String(state.categoryId);
  const match = categories.find((c) => c.slug === state.suggestedSlug);
  return match ? String(match.id) : '';
}
