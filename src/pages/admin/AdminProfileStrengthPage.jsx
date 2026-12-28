import { useEffect, useState } from 'react';
import { adminApi, ApiClientError, profilesApi } from '../../lib/api';
import AdminLayout from './AdminLayout';

export default function AdminProfileStrengthPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    let active = true;
    profilesApi
      .getStrengthConfig()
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
  }, []);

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
      await adminApi.updateSetting('profile_strength', {
        items: items.map((it) => ({
          key: it.key,
          label: String(it.label || '').trim(),
          enabled: Boolean(it.enabled),
          points: Math.max(0, Math.min(100, Math.round(Number(it.points) || 0))),
        })),
      });
      setSuccessMsg('Profile strength weights saved! Service provider dashboards will reflect these immediately.');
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
          <p>
            Configure which criteria count toward a Service Provider&apos;s Profile Strength percentage and how many
            points each item is worth.
          </p>
        </div>
        <span className="rp-badge badge-gold">Total Active: {totalPoints} pts</span>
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
                  <th>Criterion Label (shown on Provider Dashboard)</th>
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
              Certificates require admin approval before awarding points. Profile photos are AI/admin checked (no
              visiting cards allowed).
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
