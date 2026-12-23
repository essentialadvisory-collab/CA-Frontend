import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi, ApiClientError } from '../../lib/api';
import AdminLayout from './AdminLayout';

const PRESET_ANALYSES = [
  {
    focus: 'kyc',
    label: 'KYC Bottleneck & Onboarding Audit',
    prompt:
      'Analyze pending KYC professionals, highlight missing documents or profile gaps, and recommend immediate admin actions.',
  },
  {
    focus: 'supply_demand',
    label: 'Supply vs Demand by Category',
    prompt:
      'Compare professional supply against requirement demand across all service categories and identify coverage gaps.',
  },
  {
    focus: 'users',
    label: 'User Growth & Account Health',
    prompt:
      'Summarize business vs professional registration balance, suspended accounts, and operational priorities.',
  },
];

export default function AdminAiAnalystPage() {
  const [prompt, setPrompt] = useState(PRESET_ANALYSES[0].prompt);
  const [focus, setFocus] = useState('kyc');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const runAnalysis = async (customPrompt = prompt, customFocus = focus) => {
    if (!customPrompt.trim()) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await adminApi.aiAnalyze({
        prompt: customPrompt.trim(),
        focus: customFocus,
      });
      setResult(res);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Unable to run AI platform analysis.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runAnalysis(PRESET_ANALYSES[0].prompt, PRESET_ANALYSES[0].focus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AdminLayout>
      <div className="rp-page-head">
        <div>
          <h1>AI Data Analyst &amp; Operations</h1>
          <p>
            Analyze live PostgreSQL marketplace data, identify KYC bottlenecks, and jump straight to
            operational actions.
          </p>
        </div>
        {result?.provider === 'nvidia' && (
          <span className="rp-badge badge-gold">NVIDIA AI Live Analysis</span>
        )}
      </div>

      {errorMsg && (
        <div className="rp-alert rp-alert-error" role="alert">
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="rp-tabs">
        {PRESET_ANALYSES.map((preset) => (
          <button
            key={preset.focus}
            type="button"
            className={`rp-tab-btn ${focus === preset.focus ? 'is-active' : ''}`}
            onClick={() => {
              setFocus(preset.focus);
              setPrompt(preset.prompt);
              runAnalysis(preset.prompt, preset.focus);
            }}
            disabled={loading}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <form
        className="rp-card-box"
        style={{ marginBottom: '22px' }}
        onSubmit={(e) => {
          e.preventDefault();
          runAnalysis(prompt, 'general');
        }}
      >
        <div className="rp-form-field">
          <label htmlFor="admin-ai-prompt">Ask AI to Analyze Live Platform Data</label>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <input
              id="admin-ai-prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Which pending KYC professionals have uploaded documents?"
              style={{ flex: 1, minWidth: '240px' }}
            />
            <button type="submit" className="rp-btn-gold" disabled={loading || !prompt.trim()}>
              {loading ? 'Analyzing Data...' : 'Run AI Analysis'}
            </button>
          </div>
        </div>
      </form>

      {loading ? (
        <div className="rp-skeleton" />
      ) : (
        result && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: '20px', alignItems: 'start' }}>
            <section className="rp-card-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Operational Insights</h2>
                <span className="rp-badge badge-navy">{focus.replace('_', ' ')}</span>
              </div>
              <div style={{ whiteSpace: 'pre-wrap', fontSize: '0.92rem', lineHeight: 1.65, color: '#1e293b' }}>
                {result.analysis}
              </div>

              <div
                style={{
                  marginTop: '18px',
                  paddingTop: '14px',
                  borderTop: '1px solid #f1f5f9',
                  display: 'flex',
                  gap: '10px',
                  flexWrap: 'wrap',
                }}
              >
                <Link to="/admin/kyc" className="rp-btn-navy">
                  Review KYC Queue →
                </Link>
                <Link to="/admin/users" className="rp-btn-outline">
                  Manage Users
                </Link>
                <Link to="/admin/requirements" className="rp-btn-outline">
                  Requirements Oversight
                </Link>
              </div>
            </section>

            <section className="rp-card-box" style={{ padding: 0 }}>
              <div style={{ padding: '16px 18px', borderBottom: '1px solid #e2e8f0' }}>
                <h3 style={{ margin: 0, fontSize: '1rem' }}>Live Category Supply vs Demand</h3>
              </div>
              <div className="rp-table-wrap">
                <table className="rp-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Pros</th>
                      <th>Reqs</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(result.snapshot?.categoryBreakdown || []).map((row) => (
                      <tr key={row.name}>
                        <td>{row.name}</td>
                        <td>
                          <span className="rp-badge badge-gold">{row.professionals_count}</span>
                        </td>
                        <td>
                          <span className="rp-badge badge-navy">{row.requirements_count}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )
      )}
    </AdminLayout>
  );
}
