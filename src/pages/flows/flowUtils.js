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

/** Options picked for a question (several allowed). Reads the older single-choice shape too. */
export function answerChoices(answer) {
  if (!answer) return [];
  if (Array.isArray(answer.choices)) return answer.choices;
  return answer.choice ? [answer.choice] : [];
}

export const emptyAnswer = () => ({ choices: [], other: '' });

/** Answer text for a question ("A, B, my own words"), or '' when skipped. */
export function answerText(answer) {
  if (!answer) return '';
  return answerChoices(answer)
    .map((c) => (c === '__other' ? String(answer.other || '').trim() : c))
    .filter(Boolean)
    .join(', ');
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
