import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ApiClientError,
  authApi,
  getSignedDocumentUrl,
  notificationsApi,
  uploadDocument,
} from '../lib/api';
import { useAuth } from '../context/AuthContext';
import BusinessLayout from './business/BusinessLayout';
import PasswordChecklist from '../Components/PasswordChecklist';
import { passwordError } from '../lib/passwordPolicy';
import { LINKEDIN_ENABLED, startLinkedInConnect } from '../lib/linkedinConnect';
import ProfessionalLayout from './professional/ProfessionalLayout';

const PREF_LABELS = [
  ['email_new_project', 'When a new project is posted matching my skills'],
  ['email_hire_interest', 'When a business is interested in hiring me'],
  ['email_local_job', 'When a local job is posted matching my skills'],
  ['email_new_comment', 'When a new comment is posted'],
  ['email_post_like', 'When someone likes my post'],
  ['email_news_announcements', 'News & announcements from RightPro'],
  ['email_staff_reachout', 'When RightPro staff reaches out to me'],
  ['email_top_bidder', 'Notify when I am top bidder'],
  ['email_marketing', 'Marketing emails'],
  ['email_monthly_newsletter', 'Monthly newsletter'],
  ['desktop_push_enabled', 'Email, desktop & mobile browser notifications'],
];

export default function AccountSettingsPage() {
  const { user, refreshUser, switchRole, logout, replaceToken } = useAuth();
  const navigate = useNavigate();
  // ?tax=update or ?tax=exempt arrives from the GST pop-up shown after a profile save.
  const [searchParams] = useSearchParams();
  const taxIntent = ['update', 'exempt'].includes(searchParams.get('tax')) ? searchParams.get('tax') : '';
  const taxRef = useRef(null);
  const gstInputRef = useRef(null);
  const exemptReasonRef = useRef(null);

  const [username, setUsername] = useState(user?.username || '');
  const [userAvailMsg, setUserAvailMsg] = useState('');
  const [tax, setTax] = useState({
    pan_number: user?.pan_number || '',
    gst_number: user?.gst_number || '',
    gst_exempt: Boolean(user?.gst_exempt) || taxIntent === 'exempt',
    gst_exempt_reason: user?.gst_exempt_reason || 'turnover_below_limit',
  });
  const [pw, setPw] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [prefs, setPrefs] = useState({});
  // Two-step sign-in: the password box shows while turning it on/off
  const [tfa, setTfa] = useState({ open: false, password: '', busy: false });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Bring the Tax Information section into view and focus the field the user chose to fill.
  useEffect(() => {
    if (!taxIntent) return;
    taxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const field = taxIntent === 'exempt' ? exemptReasonRef.current : gstInputRef.current;
    field?.focus({ preventScroll: true });
  }, [taxIntent]);

  useEffect(() => {
    notificationsApi.getPreferences().then((res) => setPrefs(res.preferences || {})).catch(() => {});
  }, []);

  const Layout = user?.role === 'professional' ? ProfessionalLayout : BusinessLayout;
  const trust = user?.trust_score || { total: 0, max: 60, status: 'Unverified', breakdown: {} };
  const completion = user?.profile_completion || { percent: 0, items: [] };

  const flash = (ok, text) => {
    if (ok) {
      setMsg(text);
      setErr('');
    } else {
      setErr(text);
      setMsg('');
    }
  };

  const checkUsername = async () => {
    try {
      const res = await authApi.checkUsername(username.trim());
      setUserAvailMsg(res.available ? '✓ Username is available!' : '✗ Username is taken.');
    } catch (e) {
      setUserAvailMsg(e.message);
    }
  };

  const saveUsername = async () => {
    try {
      await authApi.updateUsername(username.trim());
      await refreshUser();
      flash(true, 'Username updated.');
    } catch (e) {
      flash(false, e.message);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const up = await uploadDocument(file, 'avatars');
      const res = await authApi.updateProfilePhoto(up.filePath);
      await refreshUser();
      flash(true, res.message);
    } catch (error) {
      flash(false, error instanceof ApiClientError ? error.message : 'Photo upload failed.');
    }
  };

  const saveTax = async (e) => {
    e.preventDefault();
    try {
      const res = await authApi.updateTaxInfo(tax);
      await refreshUser();
      flash(true, res.message);
    } catch (error) {
      flash(false, error.message);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    const pwProblem = passwordError(pw.new_password);
    if (pwProblem) return flash(false, pwProblem);
    if (pw.new_password !== pw.confirm_password) return flash(false, 'New password and repeat password do not match.');
    try {
      const res = await authApi.changePassword(pw);
      replaceToken(res.token); // other devices are signed out; this one stays signed in
      setPw({ current_password: '', new_password: '', confirm_password: '' });
      flash(true, res.message);
    } catch (error) {
      flash(false, error.message);
    }
  };

  const togglePref = async (key) => {
    const nextVal = !prefs[key];
    setPrefs((p) => ({ ...p, [key]: nextVal }));
    await notificationsApi.updatePreferences({ [key]: nextVal }).catch(() => {});
  };

  const handleToggle2FA = async (e) => {
    e.preventDefault();
    setTfa((t) => ({ ...t, busy: true }));
    try {
      const res = await authApi.toggle2FA(!user?.two_factor_enabled, tfa.password);
      await refreshUser();
      setTfa({ open: false, password: '', busy: false });
      flash(true, res.message);
    } catch (error) {
      setTfa((t) => ({ ...t, busy: false }));
      flash(false, error.message);
    }
  };

  const connectLinkedIn = async () => {
    try {
      await startLinkedInConnect('/settings#trust-verification');
    } catch (error) {
      flash(false, error.message);
    }
  };

  const disconnectTrust = async (provider) => {
    try {
      await authApi.connectTrust(provider, false);
      await refreshUser();
      flash(true, `${provider === 'linkedin' ? 'LinkedIn' : 'Facebook'} disconnected.`);
    } catch (error) {
      flash(false, error.message);
    }
  };

  const handleDeactivate = async () => {
    if (!window.confirm('Deactivate your account? All notification emails will pause until you sign back in.')) return;
    try {
      await authApi.deactivateAccount();
      logout();
      navigate('/', { replace: true });
    } catch (error) {
      flash(false, error.message);
    }
  };

  return (
    <Layout>
      <div className="rp-page-head">
        <div>
          <h1>Account Settings &amp; Trust</h1>
          <p>
            Manage your dual-role mode, username, profile photo, tax info, security, and notifications.
            Rating: <strong>★ {Number(user?.rating_avg || 3).toFixed(1)}</strong> ({user?.rating_count || 0} reviews)
          </p>
        </div>
      </div>

      {err && <div className="rp-alert rp-alert-error"><span>{err}</span></div>}
      {msg && <div className="rp-alert rp-alert-success"><span>{msg}</span></div>}

      <div className="rp-form-grid" style={{ alignItems: 'start' }}>
        {/* Account Type Switcher */}
        <section className="rp-card-box">
          <h3 style={{ marginTop: 0 }}>Account Type (One-Click Switch)</h3>
          <p style={{ color: '#64748b', fontSize: '0.86rem' }}>
            Current mode: <strong>{user?.role === 'professional' ? 'Looking to Work (Provider)' : 'Looking to Hire (Business)'}</strong>
          </p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" className={user?.role === 'professional' ? 'rp-btn-gold' : 'rp-btn-outline'} onClick={() => switchRole('professional').then(() => navigate('/professional/dashboard'))}>
              I am looking to Work
            </button>
            <button type="button" className={user?.role === 'business' ? 'rp-btn-navy' : 'rp-btn-outline'} onClick={() => switchRole('business').then(() => navigate('/business/dashboard'))}>
              I am looking to Hire
            </button>
          </div>
        </section>

        {/* Unique Username */}
        <section className="rp-card-box">
          <h3 style={{ marginTop: 0 }}>Unique Username</h3>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} style={{ flex: 1, padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            <button type="button" className="rp-btn-outline" onClick={checkUsername}>Check</button>
            <button type="button" className="rp-btn-navy" onClick={saveUsername}>Save</button>
          </div>
          {userAvailMsg && <small style={{ display: 'block', marginTop: '6px', color: '#475569' }}>{userAvailMsg}</small>}
        </section>

        {/* Profile Photo (No Visiting Card) */}
        <section className="rp-card-box">
          <h3 style={{ marginTop: 0 }}>Profile Photo</h3>
          <p style={{ color: '#64748b', fontSize: '0.84rem' }}>
            <strong>No visiting cards allowed.</strong> Photos go live immediately (no admin approval required). Status:{' '}
            <span className={`rp-badge ${user?.profile_photo_status === 'rejected' ? 'badge-red' : 'badge-green'}`}>
              {user?.profile_photo_path ? (user?.profile_photo_status === 'rejected' ? 'rejected' : 'active') : 'none'}
            </span>
          </p>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <input type="file" accept="image/jpeg,image/png" onChange={handlePhotoUpload} />
            {user?.profile_photo_path && (
              <button type="button" className="rp-btn-outline" onClick={() => getSignedDocumentUrl(user.profile_photo_path)}>
                View Photo
              </button>
            )}
          </div>
        </section>

        {/* Trust & Verification */}
        <section id="trust-verification" className="rp-card-box" style={{ scrollMarginTop: '90px' }}>
          <h3 style={{ marginTop: 0 }}>
            Trust &amp; Verification: <span className="rp-badge badge-gold">{trust.status} ({trust.total}/{trust.max} pts)</span>
          </h3>
          <ul style={{ paddingLeft: '18px', fontSize: '0.86rem', lineHeight: 1.8 }}>
            <li>Email Verified: <strong>{user?.email_verified ? '✓ +5 pts' : '0 pts'}</strong></li>
            <li>Phone Verified: <strong>{user?.phone_verified ? '✓ +10 pts' : '0 pts'}</strong></li>
            <li>
              Facebook: <strong>{user?.facebook_connected ? '✓ +20 pts' : '0 pts'}</strong>{' '}
              {user?.facebook_connected ? (
                <button type="button" className="rp-btn-outline" style={{ padding: '2px 8px', fontSize: '0.75rem' }} onClick={() => disconnectTrust('facebook')}>
                  Disconnect
                </button>
              ) : (
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>(coming soon)</span>
              )}
            </li>
            <li>
              LinkedIn:{' '}
              <strong style={user?.linkedin_connected ? { color: '#16a34a' } : undefined}>
                {user?.linkedin_connected ? '✓ Connected · +25 pts' : '0 pts'}
              </strong>{' '}
              {user?.linkedin_connected ? (
                <button type="button" className="rp-btn-outline" style={{ padding: '2px 8px', fontSize: '0.75rem' }} onClick={() => disconnectTrust('linkedin')}>
                  Disconnect
                </button>
              ) : LINKEDIN_ENABLED ? (
                <button type="button" className="rp-btn-outline" style={{ padding: '2px 8px', fontSize: '0.75rem' }} onClick={connectLinkedIn}>
                  Connect with LinkedIn
                </button>
              ) : (
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>(coming soon)</span>
              )}
            </li>
          </ul>
          <div style={{ fontSize: '0.82rem', color: '#475569' }}>
            Profile Strength: <strong>{completion.percent}%</strong>
          </div>
        </section>

        {/* Tax Information */}
        <section
          id="tax-info"
          ref={taxRef}
          className={`rp-card-box ${taxIntent ? 'tax-info-focus' : ''}`}
          style={{ scrollMarginTop: '90px' }}
        >
          <h3 style={{ marginTop: 0 }}>Tax Information (PAN &amp; GSTIN)</h3>
          {taxIntent === 'exempt' && (
            <p className="tax-info-hint">
              <strong>Exempt from GSTIN as of now</strong> is selected. Choose a reason, then click Save Tax Info.
            </p>
          )}
          {taxIntent === 'update' && (
            <p className="tax-info-hint">Enter your 15-character GSTIN (and PAN), then click Save Tax Info.</p>
          )}
          <form onSubmit={saveTax} className="rp-form-field" style={{ gap: '10px' }}>
            <input placeholder="PAN Number (ABCDE1234F)" value={tax.pan_number} onChange={(e) => setTax((t) => ({ ...t, pan_number: e.target.value.toUpperCase() }))} />
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input type="checkbox" style={{ width: 'auto' }} checked={tax.gst_exempt} onChange={(e) => setTax((t) => ({ ...t, gst_exempt: e.target.checked }))} />
              Exempt from GSTIN as of now
            </label>
            {tax.gst_exempt ? (
              <select ref={exemptReasonRef} aria-label="Reason for GST exemption" value={tax.gst_exempt_reason} onChange={(e) => setTax((t) => ({ ...t, gst_exempt_reason: e.target.value }))}>
                <option value="turnover_below_limit">Aggregate turnover is less than threshold</option>
                <option value="exempt_service">Service is exempt</option>
                <option value="others">Others</option>
              </select>
            ) : (
              <input ref={gstInputRef} aria-label="GSTIN" placeholder="GSTIN (15 characters)" value={tax.gst_number} onChange={(e) => setTax((t) => ({ ...t, gst_number: e.target.value.toUpperCase() }))} />
            )}
            <button type="submit" className="rp-btn-navy">Save Tax Info</button>
          </form>
        </section>

        {/* Password & 2FA */}
        <section className="rp-card-box">
          <h3 style={{ marginTop: 0 }}>Security (Password &amp; 2FA)</h3>
          <form onSubmit={handlePasswordChange} className="rp-form-field" style={{ gap: '8px', marginBottom: '16px' }}>
            <input type="password" placeholder="Current password" value={pw.current_password} onChange={(e) => setPw((p) => ({ ...p, current_password: e.target.value }))} required />
            <input type="password" placeholder="New password" autoComplete="new-password" aria-describedby="settings-pw-rules" value={pw.new_password} onChange={(e) => setPw((p) => ({ ...p, new_password: e.target.value }))} required />
            <PasswordChecklist password={pw.new_password} id="settings-pw-rules" />
            <input type="password" placeholder="Repeat new password" value={pw.confirm_password} onChange={(e) => setPw((p) => ({ ...p, confirm_password: e.target.value }))} required />
            <button type="submit" className="rp-btn-gold">Change Password</button>
          </form>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', paddingTop: '12px', borderTop: '1px solid #f1f5f9' }}>
            <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>
              Two-step sign-in: {user?.two_factor_enabled ? 'ON' : 'OFF'}
              <small style={{ display: 'block', fontWeight: 400, color: '#64748b', marginTop: '2px' }}>
                After your password, we email you a 6-digit code to finish signing in.
              </small>
            </span>
            {!tfa.open && (
              <button type="button" className="rp-btn-outline" onClick={() => setTfa({ open: true, password: '', busy: false })}>
                {user?.two_factor_enabled ? 'Turn off' : 'Turn on'}
              </button>
            )}
          </div>
          {tfa.open && (
            <form onSubmit={handleToggle2FA} className="rp-form-field" style={{ gap: '8px', marginTop: '10px' }}>
              <label htmlFor="tfa-password" style={{ fontSize: '0.82rem' }}>
                Enter your current password to {user?.two_factor_enabled ? 'turn off' : 'turn on'} two-step sign-in
              </label>
              <input
                id="tfa-password"
                type="password"
                autoComplete="current-password"
                value={tfa.password}
                onChange={(e) => setTfa((t) => ({ ...t, password: e.target.value }))}
                required
                autoFocus
              />
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button type="button" className="rp-btn-outline" onClick={() => setTfa({ open: false, password: '', busy: false })}>
                  Cancel
                </button>
                <button type="submit" className="rp-btn-gold" disabled={tfa.busy || !tfa.password}>
                  {tfa.busy ? 'Saving…' : user?.two_factor_enabled ? 'Turn off' : 'Turn on'}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Notification Preferences */}
        <section id="notifications" className="rp-card-box full-span" style={{ scrollMarginTop: '90px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '12px' }}>
            <div>
              <h3 style={{ margin: 0 }}>Email, Desktop &amp; Mobile Notification Preferences</h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                All notifications are <strong>ON (Yes) by default</strong>. Toggle any alert off if you prefer fewer messages.
              </p>
            </div>
            {typeof window !== 'undefined' && 'Notification' in window && (
              <button
                type="button"
                className="rp-btn-outline"
                onClick={async () => {
                  const perm = await window.Notification.requestPermission();
                  if (perm === 'granted') {
                    new window.Notification('RightPro Notifications Active', {
                      body: 'You will now receive instant desktop & mobile alerts.',
                    });
                    flash(true, 'Browser desktop & mobile notifications enabled!');
                  } else if (perm === 'denied') {
                    flash(false, 'Browser notifications are blocked. Enable them in your browser site settings.');
                  }
                }}
              >
                {window.Notification.permission === 'granted'
                  ? '✓ Browser Alerts Active'
                  : 'Enable Browser Alerts'}
              </button>
            )}
          </div>
          <div className="rp-form-grid">
            {PREF_LABELS.map(([key, label]) => (
              <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', cursor: 'pointer' }}>
                <input type="checkbox" style={{ width: 'auto' }} checked={prefs[key] !== false} onChange={() => togglePref(key)} />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </section>

        {/* Deactivate Account */}
        <section className="rp-card-box full-span" style={{ borderColor: '#fecaca' }}>
          <h3 style={{ marginTop: 0, color: '#991b1b' }}>Deactivate Account</h3>
          <p style={{ fontSize: '0.86rem', color: '#64748b' }}>
            Once deactivated, no further messages or emails will be sent. Only an &ldquo;Activate your account&rdquo;
            reminder email will be sent once every 30 days. Sign in anytime to reactivate immediately.
          </p>
          <button type="button" className="rp-btn-outline" style={{ color: '#b91c1c', borderColor: '#fecaca' }} onClick={handleDeactivate}>
            Deactivate My Account
          </button>
        </section>
      </div>
    </Layout>
  );
}
