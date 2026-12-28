import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi, ApiClientError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import AdminLayout from './AdminLayout';
import { isSuperAdmin } from './adminAccess';

/** Platform-wide settings stored in platform_settings ('general' key). */
export default function AdminSettingsPage() {
  const { user } = useAuth();
  const [general, setGeneral] = useState(null);
  const [fee, setFee] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    let active = true;
    adminApi
      .getSettings()
      .then((res) => {
        if (!active) return;
        const g = (res.settings || []).find((s) => s.key === 'general')?.value || {};
        setGeneral(g);
        setFee(String(g.platformFeePercent ?? 5));
      })
      .catch((err) => active && setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to load settings.'));
    return () => {
      active = false;
    };
  }, []);

  const save = async (e) => {
    e.preventDefault();
    const pct = Number(fee);
    if (!Number.isFinite(pct) || pct < 0 || pct > 30) {
      setErrorMsg('Platform fee must be between 0% and 30%.');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const value = { ...general, platformFeePercent: Math.round(pct * 100) / 100 };
      await adminApi.updateSetting('general', value);
      setGeneral(value);
      setSuccessMsg('Settings saved. New hires use the updated fee.');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="rp-page-head">
        <div>
          <h1>Platform Settings</h1>
          <p>Platform-wide controls. Changes apply straight away.</p>
        </div>
      </div>

      {errorMsg && (
        <div className="rp-alert rp-alert-error" role="alert">
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="rp-alert rp-alert-success" role="status">
          <span>{successMsg}</span>
        </div>
      )}

      {!general ? (
        <div className="rp-skeleton" />
      ) : (
        <form className="rp-card-box adm-form" onSubmit={save} style={{ marginBottom: 20 }}>
          <h3 style={{ marginTop: 0 }}>Fees</h3>
          <label style={{ maxWidth: 320 }}>
            Platform fee on hired projects (%)
            <input type="number" min="0" max="30" step="0.5" value={fee} onChange={(e) => setFee(e.target.value)} required />
          </label>
          <p className="adm-fu-sub">Charged on the agreed amount when a business hires a professional. Existing engagements keep the fee they were hired at.</p>
          <div className="adm-modal-actions">
            <button type="submit" className="rp-btn-gold" disabled={saving}>
              {saving ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        </form>
      )}

      <div className="adm-settings-links">
        <Link to="/admin/profile-strength" className="rp-card-box">
          <strong>Profile strength</strong>
          <span className="adm-fu-sub">Weights for service providers and businesses</span>
        </Link>
        <Link to="/admin/promo-codes" className="rp-card-box">
          <strong>Promo codes</strong>
          <span className="adm-fu-sub">Discounts and their validity</span>
        </Link>
        {isSuperAdmin(user) && (
          <Link to="/admin/team" className="rp-card-box">
            <strong>Team &amp; roles</strong>
            <span className="adm-fu-sub">Staff logins and what each can access</span>
          </Link>
        )}
      </div>
    </AdminLayout>
  );
}
