import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiClientError } from '../lib/api';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';
import '../Login.css';

export default function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { googleLogin } = useAuth();
  const [errorMsg, setErrorMsg] = useState('');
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
      if (!isSupabaseConfigured || !supabase) {
        throw new Error('Google Sign-In is not configured on the frontend yet.');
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
        throw new Error('Could not retrieve your Google session. Please try signing in again.');
      }

      const res = await googleLogin({
        access_token: data.session.access_token,
        expected_role: expectedRole,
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
          navigate(safeNext || getDashboardPathForRole(res.user.role, res.user), { replace: true });
        }
      })
      .catch((err) => {
        localStorage.removeItem('rightpro_oauth_role');
        if (isMounted) {
          if (err instanceof ApiClientError) {
            setErrorMsg(err.message);
          } else {
            setErrorMsg(err?.message || 'Failed to complete Google Sign-In. Please try again.');
          }
        }
      });

    return () => {
      isMounted = false;
    };
  }, [expectedRole, googleLogin, navigate, searchParams]);

  return (
    <div className={`auth-page portal-${expectedRole}`}>
      <div className="auth-shell">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <div className="auth-card-header">
            <span className="auth-badge">
              {expectedRole === 'professional' ? 'PROFESSIONAL PORTAL' : 'BUSINESS PORTAL'}
            </span>
            <h1>{errorMsg ? 'Sign-In Failed' : 'Completing Google Sign-In...'}</h1>
            <p>
              {errorMsg
                ? 'We could not complete your authentication.'
                : 'Verifying your Google account with RightPro.'}
            </p>
          </div>

          {errorMsg && (
            <>
              <div className="auth-alert" role="alert">
                {errorMsg}
              </div>
              <Link
                to={`/login/${expectedRole}`}
                className="auth-submit-btn"
                style={{ textDecoration: 'none' }}
              >
                Back to {expectedRole === 'professional' ? 'Professional' : 'Business'} Login
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
