import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiClientError, authApi } from '../lib/api';
import { getSupabase } from '../lib/supabase';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';
import '../Login.css';

export default function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { googleLogin, refreshUser } = useAuth();
  const [errorMsg, setErrorMsg] = useState('');
  const [needsConsent, setNeedsConsent] = useState(false);
  const exchangePromiseRef = useRef(null);

  const roleParam = searchParams.get('role');
  const storedRole = localStorage.getItem('rightpro_oauth_role');
  const expectedRole = ['business', 'professional'].includes(roleParam)
    ? roleParam
    : ['business', 'professional'].includes(storedRole)
    ? storedRole
    : 'business';

  useEffect(() => {
    let isMounted = true;

    async function runExchange() {
      const supabase = await getSupabase();
      if (!supabase) {
        throw new Error('Social sign-in is not configured on the frontend yet.');
      }

      const oauthError = searchParams.get('error_description') || searchParams.get('error');
      if (oauthError) {
        throw new Error(oauthError);
      }

      let { data, error } = await supabase.auth.getSession();

      if (!data?.session?.access_token) {
        const code = searchParams.get('code');
        if (code) {
          const exchanged = await supabase.auth.exchangeCodeForSession(code);
          data = exchanged.data;
          error = exchanged.error;
        }
      }

      if (error || !data?.session?.access_token) {
        throw new Error('Could not retrieve your sign-in session. Please try signing in again.');
      }

      // "Connect LinkedIn" from settings: verify the LinkedIn account, keep the RightPro session.
      if (localStorage.getItem('rightpro_oauth_intent') === 'link_linkedin') {
        localStorage.removeItem('rightpro_oauth_intent');
        try {
          await authApi.connectLinkedIn(data.session.access_token);
        } finally {
          await supabase.auth.signOut({ scope: 'local' });
        }
        const user = await refreshUser();
        return { user };
      }

      // Set on the Register screen when the user ticked the legal consent box.
      const consentAccepted = localStorage.getItem('rightpro_oauth_consent') === '1';
      localStorage.removeItem('rightpro_oauth_consent');
      const res = await googleLogin({
        access_token: data.session.access_token,
        expected_role: expectedRole,
        consent_accepted: consentAccepted,
      }).catch(async (err) => {
        await supabase.auth.signOut({ scope: 'local' });
        throw err;
      });

      localStorage.removeItem('rightpro_oauth_role');
      await supabase.auth.signOut({ scope: 'local' });
      return res;
    }

    if (!exchangePromiseRef.current) {
      exchangePromiseRef.current = runExchange();
    }

    exchangePromiseRef.current
      .then((res) => {
        if (isMounted) {
          const storedNext = localStorage.getItem('rightpro_oauth_next') || '';
          localStorage.removeItem('rightpro_oauth_next');
          const safeNext = storedNext.startsWith('/') && !storedNext.startsWith('//') ? storedNext : '';
          navigate(safeNext || getDashboardPathForRole(res.user?.role, res.user), { replace: true });
        }
      })
      .catch((err) => {
        localStorage.removeItem('rightpro_oauth_role');
        localStorage.removeItem('rightpro_oauth_intent');
        if (isMounted) {
          if (err instanceof ApiClientError) {
            setNeedsConsent(err.details?.code === 'consent_required');
            setErrorMsg(err.message);
          } else {
            setErrorMsg(err?.message || 'Failed to complete sign-in. Please try again.');
          }
        }
      });

    return () => {
      isMounted = false;
    };
  }, [expectedRole, googleLogin, refreshUser, navigate, searchParams]);

  return (
    <div className={`auth-page portal-${expectedRole}`}>
      <div className="auth-shell">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <div className="auth-card-header">
            <span className="auth-badge">
              {expectedRole === 'professional' ? 'PROFESSIONAL PORTAL' : 'BUSINESS PORTAL'}
            </span>
            <h1>{needsConsent ? 'Create your account' : errorMsg ? 'Sign-In Failed' : 'Completing sign-in...'}</h1>
            <p>
              {needsConsent
                ? 'One more step before we create your RightPro account.'
                : errorMsg
                  ? 'We could not complete your authentication.'
                  : 'Verifying your account with RightPro.'}
            </p>
          </div>

          {errorMsg && (
            <>
              <div className="auth-alert" role="alert">
                {errorMsg}
              </div>
              <Link
                to={needsConsent ? `/login/${expectedRole}?mode=register` : `/login/${expectedRole}`}
                className="auth-submit-btn"
                style={{ textDecoration: 'none' }}
              >
                {needsConsent
                  ? 'Go to Register'
                  : `Back to ${expectedRole === 'professional' ? 'Professional' : 'Business'} Login`}
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
