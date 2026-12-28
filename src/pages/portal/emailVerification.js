import { useEffect, useState } from 'react';
import { ApiClientError, authApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

const PROMPT_KEY = 'rightpro_verify_prompt_seen';

/**
 * Email verification for accounts registered with email + password (Google / LinkedIn
 * sign-ups are verified by the provider). Shared by the post-login pop-up and the banner.
 */
export function useEmailVerification() {
  const { user, refreshUser } = useAuth();
  const needsVerify = Boolean(user && !user.email_verified);
  const [state, setState] = useState('idle'); // idle | sending | sent | error
  const [message, setMessage] = useState('');
  const [demoUrl, setDemoUrl] = useState('');

  const send = async () => {
    if (state === 'sending') return;
    setState('sending');
    setMessage('');
    try {
      const res = await authApi.sendVerification();
      if (res.alreadyVerified) {
        await refreshUser();
        return;
      }
      setState('sent');
      setMessage(res.message);
      setDemoUrl(res.demoVerifyUrl || '');
    } catch (err) {
      setState('error');
      setMessage(err instanceof ApiClientError ? err.message : 'Could not send the email right now. Please try again.');
    }
  };

  // After a link was sent, check again when the user comes back to this tab (they may have
  // clicked the link in their inbox), so the prompt and banner disappear without a reload.
  useEffect(() => {
    if (state !== 'sent' || !needsVerify) return undefined;
    const onFocus = () => {
      if (document.visibilityState === 'visible') refreshUser();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [state, needsVerify, refreshUser]);

  return { needsVerify, email: user?.email, state, message, demoUrl, send };
}

/** The pop-up shows once per sign-in session for each account. */
export function shouldShowVerifyPrompt(user) {
  if (!user || user.email_verified) return false;
  try {
    return sessionStorage.getItem(`${PROMPT_KEY}:${user.id}`) !== '1';
  } catch {
    return true;
  }
}

export function markVerifyPromptSeen(user) {
  try {
    sessionStorage.setItem(`${PROMPT_KEY}:${user?.id}`, '1');
  } catch {
    /* storage blocked: the prompt may show again, which is harmless */
  }
}
