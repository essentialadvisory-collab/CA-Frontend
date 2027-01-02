import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiClientError, authApi, utilsApi } from './lib/api';
import { isSupabaseConfigured, getSupabase } from './lib/supabase';
import { getDashboardPathForRole, useAuth } from './context/AuthContext';
import PasswordChecklist from './Components/PasswordChecklist';
import AccountLockedNotice from './Components/AccountLockedNotice';
import TwoFactorStep from './Components/TwoFactorStep';
import { PASSWORD_HINT, passwordError } from './lib/passwordPolicy';
import './Login.css';

const PORTAL_CONFIG = {
  business: {
    role: 'business',
    title: 'Business Login',
    subtitle: 'Hire experienced B2B professionals — switch to Working mode anytime in one click.',
    badge: 'SERVICE RECEIVER • HIRING',
    accentClass: 'portal-business',
    allowRegister: true,
    allowGoogle: true,
    registerTitle: 'Create Your RightPro Account',
    registerSubtitle: 'One email works for both hiring (Business) and working (Professional).',
    emailPlaceholder: 'founder@company.com',
  },
  professional: {
    role: 'professional',
    title: 'Professional Login',
    subtitle: 'Dedicated portal for Service Providers — switch to Hiring mode anytime in one click.',
    badge: 'SERVICE PROVIDER • WORKING',
    accentClass: 'portal-professional',
    allowRegister: true,
    allowGoogle: true,
    registerTitle: 'Join as a Professional',
    registerSubtitle: 'One email works for both working (Professional) and hiring (Business).',
    emailPlaceholder: 'ca.rahul@firm.in',
  },
};

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="4" fill="#0A66C2" />
      <path fill="#fff" d="M7.1 9.4h2.6V18H7.1zM8.4 5.3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM11.3 9.4h2.5v1.2h.04c.35-.66 1.2-1.36 2.47-1.36 2.64 0 3.13 1.74 3.13 4V18h-2.6v-4.2c0-1-.02-2.29-1.4-2.29-1.4 0-1.6 1.09-1.6 2.22V18h-2.6z" />
    </svg>
  );
}

// LinkedIn sign-in appears once the LinkedIn (OIDC) provider is enabled in Supabase.
const LINKEDIN_ENABLED = import.meta.env.VITE_ENABLE_LINKEDIN === 'true';
const OAUTH_PROVIDERS = {
  google: { id: 'google', name: 'Google' },
  linkedin: { id: 'linkedin_oidc', name: 'LinkedIn' },
};

// Only same-site paths are allowed as a post-login destination.
function getSafeNext(searchParams) {
  const next = searchParams.get('next') || '';
  return next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : '';
}

function RoleLoginView({ portalKey, showPortalTabs = false }) {
  const config = PORTAL_CONFIG[portalKey] || PORTAL_CONFIG.business;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { login, register, isAuthenticated, user } = useAuth();

  const nextPath = getSafeNext(searchParams);
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    pin_code: '',
    city: '',
    state: '',
    consent_accepted: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(''); // '' | 'google' | 'linkedin'
  const googleLoading = Boolean(oauthLoading);
  // Register mode: every sign-up method stays locked until the legal terms are accepted.
  const consentMissing = mode === 'register' && !form.consent_accepted;
  const [pinLoading, setPinLoading] = useState(false);
  const [pinNote, setPinNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  // Set when the API reports the account is locked (3 wrong passwords): { email, message }
  const [lock, setLock] = useState(null);
  // Two-step sign-in in progress: { challenge, emailHint, demoCode }
  const [twoFactor, setTwoFactor] = useState(null);
  // Why the user was signed out (password changed elsewhere, suspended), shown once
  const [sessionNotice] = useState(() => {
    const msg = sessionStorage.getItem('rightpro_session_notice');
    if (msg) sessionStorage.removeItem('rightpro_session_notice');
    return msg || '';
  });

  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');

  useEffect(() => {
    setMode(searchParams.get('mode') === 'register' ? 'register' : 'login');
    setErrorMsg('');
    setFieldErrors({});
  }, [portalKey, searchParams]);

  useEffect(() => {
    if (isAuthenticated && user?.role) {
      navigate(nextPath || getDashboardPathForRole(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate, nextPath]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    if (errorMsg) setErrorMsg('');
  };

  const lookupPin = async (rawPin) => {
    const pin = String(rawPin || '').replace(/\D/g, '').slice(0, 6);
    if (pin.length !== 6) return;
    setPinLoading(true);
    setPinNote('');
    try {
      const res = await utilsApi.lookupPincode(pin);
      // Replace (never keep) the previous PIN's city and state.
      setForm((prev) => ({ ...prev, pin_code: pin, city: res.city || '', state: res.state || '' }));
      if (res.approximate) setPinNote(res.city ? 'Nearest district detected: please check the city.' : 'State detected: please type your city.');
    } catch {
      setForm((prev) => ({ ...prev, city: '', state: '' }));
      setPinNote('We could not find this PIN code. Please type your city and state.');
    } finally {
      setPinLoading(false);
    }
  };

  const handlePinBlur = () => lookupPin(form.pin_code);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMsg('');
    setFieldErrors({});
    setSearchParams({
      ...(nextMode === 'register' ? { mode: 'register' } : {}),
      ...(nextPath ? { next: nextPath } : {}),
    });
  };

  const handleOAuthSignIn = async (key) => {
    const provider = OAUTH_PROVIDERS[key];
    if (!isSupabaseConfigured) {
      setErrorMsg(`${provider.name} Sign-In is not configured.`);
      return;
    }
    if (consentMissing) {
      setErrorMsg('Please accept the Privacy Policy, User Agreement and Terms & Conditions to create your account.');
      return;
    }
    setErrorMsg('');
    setOauthLoading(key);
    // Lets the callback create a new account only when the terms were accepted here.
    if (mode === 'register') localStorage.setItem('rightpro_oauth_consent', '1');
    else localStorage.removeItem('rightpro_oauth_consent');
    localStorage.setItem('rightpro_oauth_role', config.role);
    if (nextPath) localStorage.setItem('rightpro_oauth_next', nextPath);
    else localStorage.removeItem('rightpro_oauth_next');
    try {
      const supabase = await getSupabase();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: provider.id,
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) {
        setErrorMsg(error.message);
        setOauthLoading('');
      }
    } catch {
      setErrorMsg(`Unable to start ${provider.name} Sign-In. Please try again.`);
      setOauthLoading('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setFieldErrors({});

    if (mode === 'register') {
      if (form.phone && !/^[6-9]\d{9}$/.test(form.phone)) {
        setFieldErrors({ phone: ['Enter a valid 10-digit Indian mobile number.'] });
        setErrorMsg('Please check your mobile number.');
        return;
      }
      if (!form.consent_accepted) {
        setErrorMsg('Please accept the Privacy Policy, User Agreement, and Terms & Conditions to continue.');
        return;
      }
      const pwProblem = passwordError(form.password);
      if (pwProblem) {
        setErrorMsg(pwProblem);
        setFieldErrors({ password: [pwProblem] });
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await login({
          email: form.email.trim(),
          password: form.password,
          expected_role: config.role,
        });
        if (res.requires_2fa) {
          setTwoFactor({ challenge: res.challenge, emailHint: res.email_hint, demoCode: res.demo_code });
          return;
        }
        navigate(nextPath || getDashboardPathForRole(res.user.role), { replace: true });
      } else {
        const res = await register({
          role: config.role,
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          password: form.password,
          consent_accepted: true,
          ...(form.phone.trim() ? { phone: `+91 ${form.phone.trim()}` } : {}),
          ...(form.pin_code.trim() ? { pin_code: form.pin_code.trim() } : {}),
          ...(form.city.trim() ? { city: form.city.trim() } : {}),
          ...(form.state.trim() ? { state: form.state.trim() } : {}),
        });
        navigate(nextPath || getDashboardPathForRole(res.user.role), { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 423) {
        setLock({ email: form.email.trim(), message: err.message });
      } else if (err instanceof ApiClientError) {
        setErrorMsg(err.message);
        if (err.details) setFieldErrors(err.details);
      } else {
        setErrorMsg('Unable to reach the server. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotMsg('');
    try {
      const res = await authApi.forgotPassword(forgotEmail.trim());
      setForgotMsg(
        res.demoResetUrl
          ? `${res.message} Dev link: ${res.demoResetUrl}`
          : res.message
      );
    } catch (err) {
      setForgotMsg(err instanceof ApiClientError ? err.message : 'Unable to send reset link.');
    }
  };

  return (
    <div className={`auth-page ${config.accentClass}`}>
      <div className="auth-shell">
        {showPortalTabs && (
          <div className="auth-portal-tabs" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <Link to="/login/business" className={`auth-portal-tab ${portalKey === 'business' ? 'is-active' : ''}`}>
              <span className="tab-dot dot-business" />
              Business (Hire)
            </Link>
            <Link to="/login/professional" className={`auth-portal-tab ${portalKey === 'professional' ? 'is-active' : ''}`}>
              <span className="tab-dot dot-professional" />
              Professional (Work)
            </Link>
          </div>
        )}

        <div className="auth-card">
          <div className="auth-card-header">
            <span className="auth-badge">{config.badge}</span>
            <h1>{mode === 'register' ? config.registerTitle : config.title}</h1>
            <p>{mode === 'register' ? config.registerSubtitle : config.subtitle}</p>
          </div>

          <div className="auth-mode-switch" role="tablist" aria-label="Sign in or register">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-mode-signin ${mode === 'login' ? 'is-active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-mode-register ${mode === 'register' ? 'is-active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Register
            </button>
          </div>

          {sessionNotice && mode === 'login' && !errorMsg && !lock && (
            <div className="auth-alert auth-alert--info" role="status">
              {sessionNotice}
            </div>
          )}

          {mode === 'login' && lock && lock.email === form.email.trim() ? (
            <AccountLockedNotice key={lock.email} email={lock.email} message={lock.message} />
          ) : (
            errorMsg && (
              <div className="auth-alert" role="alert">
                {errorMsg}
              </div>
            )
          )}

          {mode === 'register' && (
            <div className={`auth-consent ${form.consent_accepted ? 'is-accepted' : ''}`}>
              <label>
                <input
                  type="checkbox"
                  name="consent_accepted"
                  checked={form.consent_accepted}
                  onChange={handleChange}
                  aria-describedby="consent-hint"
                />
                <span>
                  I have read and agree to RightPro&apos;s{' '}
                  <a href="/privacy-policy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>,{' '}
                  <a href="/user-agreement" target="_blank" rel="noopener noreferrer">User Agreement</a> and{' '}
                  <a href="/terms-and-conditions" target="_blank" rel="noopener noreferrer">Terms &amp; Conditions</a>.
                </span>
              </label>
              {!form.consent_accepted && (
                <p id="consent-hint" className="auth-consent-hint">
                  Please tick this box to create your account with Google, LinkedIn or email.
                </p>
              )}
            </div>
          )}

          <button type="button" className="auth-google-btn" onClick={() => handleOAuthSignIn('google')} disabled={googleLoading || submitting || consentMissing}>
            <GoogleIcon />
            <span>{oauthLoading === 'google' ? 'Redirecting to Google...' : 'Continue with Google'}</span>
          </button>
          {LINKEDIN_ENABLED && (
            <button
              type="button"
              className="auth-google-btn auth-linkedin-btn"
              onClick={() => handleOAuthSignIn('linkedin')}
              disabled={googleLoading || submitting || consentMissing}
            >
              <LinkedInIcon />
              <span>{oauthLoading === 'linkedin' ? 'Redirecting to LinkedIn...' : 'Continue with LinkedIn'}</span>
            </button>
          )}

          <div className="auth-or-divider" aria-hidden="true">
            <span>or continue with email</span>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {mode === 'register' && (
              <div className="auth-field">
                <label htmlFor="full_name">Full Name *</label>
                <input id="full_name" name="full_name" type="text" value={form.full_name} onChange={handleChange} placeholder="Enter your full name" required />
                {fieldErrors.full_name && <span className="auth-field-error">{fieldErrors.full_name[0]}</span>}
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="email">Email Address *</label>
              <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} placeholder={config.emailPlaceholder} required />
              {fieldErrors.email && <span className="auth-field-error">{fieldErrors.email[0]}</span>}
            </div>

            {mode === 'register' && (
              <>
                <div className="auth-field">
                  <label htmlFor="phone">Mobile Number</label>
                  <div className="auth-phone-wrap">
                    <span className="auth-phone-prefix" aria-hidden="true">
                      +91
                    </span>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      value={form.phone}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10})/, '').slice(0, 10);
                        setForm((prev) => ({ ...prev, phone: digits }));
                        if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                      }}
                      placeholder="9876543210"
                      aria-label="Mobile number (India, +91)"
                    />
                  </div>
                  {fieldErrors.phone && <span className="auth-field-error">{fieldErrors.phone[0]}</span>}
                </div>
                <div className="auth-field-row">
                  <div className="auth-field">
                    <label htmlFor="pin_code">PIN Code {pinLoading ? '(detecting...)' : ''}</label>
                    <input
                      id="pin_code"
                      name="pin_code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={form.pin_code}
                      onChange={(e) => {
                        const pin = e.target.value.replace(/\D/g, '').slice(0, 6);
                        setForm((prev) => ({ ...prev, pin_code: pin }));
                        if (pin.length === 6) lookupPin(pin);
                        else setPinNote('');
                      }}
                      onBlur={() => {
                        if (form.pin_code.length === 6 && !form.city) handlePinBlur();
                      }}
                      placeholder="400001"
                    />
                  </div>
                  <div className="auth-field">
                    <label htmlFor="city">City / State</label>
                    <input
                      id="city"
                      name="city"
                      type="text"
                      value={[form.city, form.state].filter(Boolean).join(', ')}
                      onChange={(e) => {
                        const [city = '', ...rest] = e.target.value.split(',');
                        setForm((p) => ({ ...p, city: city.trimStart(), state: rest.join(',').trim() }));
                      }}
                      placeholder="Auto-filled from PIN"
                    />
                  </div>
                  {pinNote && <p className="auth-pin-note">{pinNote}</p>}
                </div>
              </>
            )}

            <div className="auth-field">
              <label htmlFor="password">Password *</label>
              <div className="auth-password-wrap">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={form.password}
                  onChange={handleChange}
                  placeholder={mode === 'login' ? 'Enter your password' : PASSWORD_HINT}
                  aria-describedby={mode === 'register' ? 'register-pw-rules' : undefined}
                  required
                />
                <button type="button" className="auth-toggle-pw" onClick={() => setShowPassword((prev) => !prev)}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {mode === 'register' && <PasswordChecklist password={form.password} id="register-pw-rules" />}
              {fieldErrors.password && <span className="auth-field-error">{fieldErrors.password[0]}</span>}
            </div>

            {mode === 'login' && (
              <div style={{ textAlign: 'right', marginTop: '-8px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(form.email);
                    setForgotMsg('');
                    setShowForgot(true);
                  }}
                  style={{ background: 'none', border: 'none', color: '#0b1d3a', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  Forgot Password?
                </button>
              </div>
            )}


            <button
              type="submit"
              className="auth-submit-btn"
              disabled={submitting || googleLoading || (mode === 'register' && !form.consent_accepted)}
            >
              {submitting ? (mode === 'login' ? 'Signing in...' : 'Creating account...') : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          {mode === 'register' ? (
            <div className="auth-register-alt">
              {portalKey === 'professional' ? (
                <>
                  <span>Looking to hire a professional instead?</span>
                  <Link to={`/login/business?mode=register${nextPath ? `&next=${encodeURIComponent(nextPath)}` : ''}`}>
                    Register as a Service Receiver →
                  </Link>
                </>
              ) : (
                <>
                  <span>Are you a CA, CS, lawyer or consultant?</span>
                  <Link to="/login/professional?mode=register">Register as a Service Provider →</Link>
                </>
              )}
            </div>
          ) : (
            portalKey === 'professional' && (
              <p className="auth-portal-footer">
                Want to hire instead? <Link to="/login/business">Go to Business Login →</Link>
              </p>
            )
          )}
        </div>
      </div>

      {twoFactor && (
        <div className="rp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Enter sign-in code">
          <div className="rp-modal-card" style={{ maxWidth: '420px' }}>
            <TwoFactorStep
              challenge={twoFactor.challenge}
              emailHint={twoFactor.emailHint}
              demoCode={twoFactor.demoCode}
              onDone={(data) => navigate(nextPath || getDashboardPathForRole(data.user.role), { replace: true })}
              onCancel={() => {
                setTwoFactor(null);
                setForm((prev) => ({ ...prev, password: '' }));
              }}
            />
          </div>
        </div>
      )}

      {showForgot && (
        <div className="rp-modal-backdrop" role="dialog" aria-modal="true">
          <div className="rp-modal-card" style={{ maxWidth: '430px' }}>
            <h2 style={{ margin: '0 0 8px' }}>Reset Password</h2>
            <p style={{ margin: '0 0 14px', color: '#64748b', fontSize: '0.88rem' }}>
              Enter your email to receive a password reset link and unlock your account.
            </p>
            <form onSubmit={handleForgotSubmit}>
              <div className="rp-form-field">
                <label htmlFor="forgot-email">Email Address</label>
                <input id="forgot-email" type="email" required value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} />
              </div>
              {forgotMsg && (
                <div className="rp-alert rp-alert-success" style={{ marginTop: '12px', wordBreak: 'break-all' }}>
                  <span>{forgotMsg}</span>
                </div>
              )}
              <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="rp-btn-outline" onClick={() => setShowForgot(false)}>Close</button>
                <button type="submit" className="rp-btn-gold">Send Reset Link</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function BusinessLoginScreen() {
  return <RoleLoginView portalKey="business" showPortalTabs={false} />;
}

export function ProfessionalLoginScreen() {
  return <RoleLoginView portalKey="professional" showPortalTabs={false} />;
}

export default function Login() {
  return <RoleLoginView portalKey="business" showPortalTabs />;
}
