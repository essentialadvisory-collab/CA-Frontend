import { useEffect, useState } from 'react';
import { adminApi, ApiClientError, profilesApi } from '../../lib/api';
import AdminLayout from './AdminLayout';

const AUDIENCES = {
  professional: {
    tab: 'Service providers',
    settingKey: 'profile_strength',
    intro: "Configure which criteria count toward a Service Provider's Profile Strength percentage and how many points each item is worth.",
    labelHead: 'Criterion Label (shown on Provider Dashboard)',
    saved: 'Profile strength weights saved! Service provider dashboards will reflect these immediately.',
    footnote:
      'Certificates require admin approval before awarding points. Profile photos are AI/admin checked (no visiting cards allowed).',
  },
  business: {
    tab: 'Businesses (service receivers)',
    settingKey: 'business_profile_strength',
    intro:
      'Configure the optional Company Profile strength shown to businesses. Every item is optional for them; a business below 80% is gently reminded to complete its profile.',
    labelHead: 'Criterion Label (shown on Business Dashboard)',
    saved: 'Business profile strength saved! Business dashboards will reflect these within a minute.',
    footnote:
      'Location needs a valid 6-digit PIN code. LinkedIn is used only for the score and is never shown to service providers.',
  },
};

export default function AdminProfileStrengthPage() {
  const [audience, setAudience] = useState('professional');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    let active = true;
    profilesApi
      .getStrengthConfig(audience === 'business' ? 'business' : undefined)
      .then((res) => {
        if (active) setItems(res.items || []);
      })
      .catch((err) => {
        if (active) setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to load profile strength rules.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [audience]);

  const switchAudience = (next) => {
    if (next === audience) return;
    setLoading(true);
    setItems([]);
    setErrorMsg('');
    setSuccessMsg('');
    setAudience(next);
  };
  const conf = AUDIENCES[audience];

  const updateItem = (key, patch) => {
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...patch } : it)));
    setSuccessMsg('');
    setErrorMsg('');
  };

  const totalPoints = items.reduce((sum, it) => sum + (it.enabled ? Math.max(0, Number(it.points) || 0) : 0), 0);

  const handleSave = async (e) => {
    e.preventDefault();
    if (totalPoints <= 0) {
      setErrorMsg('Enable at least one item with points greater than 0.');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await adminApi.updateSetting(conf.settingKey, {
        items: items.map((it) => ({
          key: it.key,
          label: String(it.label || '').trim(),
          enabled: Boolean(it.enabled),
          points: Math.max(0, Math.min(100, Math.round(Number(it.points) || 0))),
        })),
      });
      setSuccessMsg(conf.saved);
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
          <h1>Profile Strength Control</h1>
          <p>{conf.intro}</p>
        </div>
        <span className="rp-badge badge-gold">Total Active: {totalPoints} pts</span>
      </div>

      <div className="rp-strength-tabs" role="tablist" aria-label="Whose profile strength">
        {Object.entries(AUDIENCES).map(([key, a]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={audience === key}
            className={audience === key ? 'rp-btn-navy' : 'rp-btn-outline'}
            onClick={() => switchAudience(key)}
          >
            {a.tab}
          </button>
        ))}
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

      {loading ? (
        <div className="rp-skeleton" />
      ) : (
        <form onSubmit={handleSave}>
          <div className="rp-card-box rp-table-wrap" style={{ padding: 0, marginBottom: '18px' }}>
            <table className="rp-table">
              <thead>
                <tr>
                  <th>Active</th>
                  <th>{conf.labelHead}</th>
                  <th style={{ width: '140px' }}>Points</th>
                  <th style={{ width: '110px' }}>Share (%)</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => {
                  const pts = it.enabled ? Math.max(0, Number(it.points) || 0) : 0;
                  const share = totalPoints > 0 ? Math.round((pts / totalPoints) * 100) : 0;
                  return (
                    <tr key={it.key} style={{ opacity: it.enabled ? 1 : 0.6 }}>
                      <td>
                        <input
                          type="checkbox"
                          checked={Boolean(it.enabled)}
                          onChange={(e) => updateItem(it.key, { enabled: e.target.checked })}
                          aria-label={`Enable ${it.key}`}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={it.label}
                          maxLength={100}
                          onChange={(e) => updateItem(it.key, { label: e.target.value })}
                          style={{
                            width: '100%',
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                          }}
                        />
                        <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '3px' }}>
                          Key: <code>{it.key}</code>
                        </div>
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={it.points}
                          onChange={(e) => updateItem(it.key, { points: e.target.value })}
                          style={{
                            width: '90px',
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                          }}
                        />
                      </td>
                      <td>
                        <span className="rp-badge badge-navy">{share}%</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.84rem', color: '#64748b' }}>
              {conf.footnote}
            </span>
            <button type="submit" className="rp-btn-gold" disabled={saving}>
              {saving ? 'Saving…' : 'Save Strength Rules'}
            </button>
          </div>
        </form>
      )}
    </AdminLayout>
  );
}
