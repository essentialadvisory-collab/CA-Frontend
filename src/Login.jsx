import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiClientError } from './lib/api';
import { getDashboardPathForRole, useAuth } from './context/AuthContext';
import './Login.css';

const PORTAL_CONFIG = {
  business: {
    role: 'business',
    title: 'Business Login',
    subtitle: 'Sign in to post requirements, review bids, and hire verified professionals.',
    badge: 'BUSINESS PORTAL',
    accentClass: 'portal-business',
    allowRegister: true,
    registerTitle: 'Create Business Account',
    registerSubtitle: 'Register your business to connect with verified CAs, CSs, and legal experts.',
    emailPlaceholder: 'founder@company.com',
  },
  professional: {
    role: 'professional',
    title: 'Professional Login',
    subtitle: 'Sign in to explore client requirements, submit bids, and manage active projects.',
    badge: 'SERVICE PROVIDER PORTAL',
    accentClass: 'portal-professional',
    allowRegister: true,
    registerTitle: 'Join as a Professional',
    registerSubtitle: 'Create your RightPro service provider profile and start receiving opportunities.',
    emailPlaceholder: 'ca.rahul@firm.in',
  },
  admin: {
    role: 'admin',
    title: 'Admin Login',
    subtitle: 'Restricted access for RightPro platform administrators and compliance reviewers.',
    badge: 'ADMINISTRATION',
    accentClass: 'portal-admin',
    allowRegister: false,
    emailPlaceholder: 'admin@rightpro.in',
  },
};

function RoleLoginView({ portalKey }) {
  const config = PORTAL_CONFIG[portalKey] || PORTAL_CONFIG.business;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { login, register, isAuthenticated, user } = useAuth();

  const initialMode =
    config.allowRegister && searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState(initialMode);

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    qualification: '',
    city: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    const nextMode =
      config.allowRegister && searchParams.get('mode') === 'register' ? 'register' : 'login';
    setMode(nextMode);
    setErrorMsg('');
    setFieldErrors({});
  }, [portalKey, config.allowRegister, searchParams]);

  useEffect(() => {
    if (isAuthenticated && user?.role) {
      navigate(getDashboardPathForRole(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (errorMsg) setErrorMsg('');
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMsg('');
    setFieldErrors({});
    if (nextMode === 'register') {
      setSearchParams({ mode: 'register' });
    } else {
      setSearchParams({});
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    setFieldErrors({});

    try {
      if (mode === 'login') {
        const res = await login({
          email: form.email.trim(),
          password: form.password,
          expected_role: config.role,
        });
        navigate(getDashboardPathForRole(res.user.role), { replace: true });
      } else {
        const payload = {
          role: config.role,
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          password: form.password,
          ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
          ...(config.role === 'professional' && form.qualification.trim()
            ? { qualification: form.qualification.trim() }
            : {}),
          ...(config.role === 'professional' && form.city.trim()
            ? { city: form.city.trim() }
            : {}),
        };
        const res = await register(payload);
        navigate(getDashboardPathForRole(res.user.role), { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMsg(err.message);
        if (err.details) {
          setFieldErrors(err.details);
        }
      } else {
        setErrorMsg('Unable to reach the server. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`auth-page ${config.accentClass}`}>
      <div className="auth-shell">
        {/* Portal Switcher */}
        <div className="auth-portal-tabs" role="tablist" aria-label="Select login portal">
          <Link
            to="/login/business"
            className={`auth-portal-tab ${portalKey === 'business' ? 'is-active' : ''}`}
          >
            <span className="tab-dot dot-business" />
            Business
          </Link>
          <Link
            to="/login/professional"
            className={`auth-portal-tab ${portalKey === 'professional' ? 'is-active' : ''}`}
          >
            <span className="tab-dot dot-professional" />
            Professional
          </Link>
          <Link
            to="/login/admin"
            className={`auth-portal-tab ${portalKey === 'admin' ? 'is-active' : ''}`}
          >
            <span className="tab-dot dot-admin" />
            Admin
          </Link>
        </div>

        <div className="auth-card">
          <div className="auth-card-header">
            <span className="auth-badge">{config.badge}</span>
            <h1>{mode === 'register' ? config.registerTitle : config.title}</h1>
            <p>{mode === 'register' ? config.registerSubtitle : config.subtitle}</p>
          </div>

          {config.allowRegister && (
            <div className="auth-mode-switch">
              <button
                type="button"
                className={mode === 'login' ? 'is-active' : ''}
                onClick={() => switchMode('login')}
              >
                Sign In
              </button>
              <button
                type="button"
                className={mode === 'register' ? 'is-active' : ''}
                onClick={() => switchMode('register')}
              >
                Register
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="auth-alert" role="alert">
              {errorMsg}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {mode === 'register' && (
              <div className="auth-field">
                <label htmlFor="full_name">Full Name</label>
                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  value={form.full_name}
                  onChange={handleChange}
                  placeholder={
                    config.role === 'professional' ? 'CA Rahul Jain' : 'Apex Enterprises / Priya Sharma'
                  }
                  required
                />
                {fieldErrors.full_name && (
                  <span className="auth-field-error">{fieldErrors.full_name[0]}</span>
                )}
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                placeholder={config.emailPlaceholder}
                required
              />
              {fieldErrors.email && (
                <span className="auth-field-error">{fieldErrors.email[0]}</span>
              )}
            </div>

            {mode === 'register' && (
              <div className="auth-field">
                <label htmlFor="phone">
                  Phone Number <span className="auth-optional">(optional)</span>
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+91 9876543210"
                />
                {fieldErrors.phone && (
                  <span className="auth-field-error">{fieldErrors.phone[0]}</span>
                )}
              </div>
            )}

            {mode === 'register' && config.role === 'professional' && (
              <div className="auth-field-row">
                <div className="auth-field">
                  <label htmlFor="qualification">
                    Qualification <span className="auth-optional">(optional)</span>
                  </label>
                  <input
                    id="qualification"
                    name="qualification"
                    type="text"
                    value={form.qualification}
                    onChange={handleChange}
                    placeholder="Chartered Accountant"
                  />
                  {fieldErrors.qualification && (
                    <span className="auth-field-error">{fieldErrors.qualification[0]}</span>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="city">
                    City <span className="auth-optional">(optional)</span>
                  </label>
                  <input
                    id="city"
                    name="city"
                    type="text"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="Mumbai"
                  />
                  {fieldErrors.city && (
                    <span className="auth-field-error">{fieldErrors.city[0]}</span>
                  )}
                </div>
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="password">Password</label>
              <div className="auth-password-wrap">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={form.password}
                  onChange={handleChange}
                  placeholder={mode === 'login' ? 'Enter your password' : 'Minimum 6 characters'}
                  required
                />
                <button
                  type="button"
                  className="auth-toggle-pw"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {fieldErrors.password && (
                <span className="auth-field-error">{fieldErrors.password[0]}</span>
              )}
            </div>

            <button type="submit" className="auth-submit-btn" disabled={submitting}>
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                ? `Sign In as ${portalKey.charAt(0).toUpperCase() + portalKey.slice(1)}`
                : `Register as ${portalKey.charAt(0).toUpperCase() + portalKey.slice(1)}`}
            </button>
          </form>

          {!config.allowRegister && (
            <p className="auth-admin-note">
              Admin accounts are provisioned internally. Contact system operations if you need access.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function BusinessLoginScreen() {
  return <RoleLoginView portalKey="business" />;
}

export function ProfessionalLoginScreen() {
  return <RoleLoginView portalKey="professional" />;
}

export function AdminLoginScreen() {
  return <RoleLoginView portalKey="admin" />;
}

export default function Login() {
  return <RoleLoginView portalKey="business" />;
}
