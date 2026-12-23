import { useEffect, useState } from 'react';
import { ApiClientError, plansApi, profilesApi, uploadDocument } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import BusinessLayout from './business/BusinessLayout';
import ProfessionalLayout from './professional/ProfessionalLayout';

export default function MembershipPage() {
  const { user, refreshUser } = useAuth();
  const [plans, setPlans] = useState([]);
  const [billing, setBilling] = useState({ activeSubscription: null, transactions: [] });
  const [promoCode, setPromoCode] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [pRes, bRes] = await Promise.all([plansApi.list(), plansApi.billing()]);
      setPlans(pRes.plans || []);
      setBilling(bRes);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSubscribe = async (planCode) => {
    setMsg('');
    setErr('');
    try {
      const res = await plansApi.subscribe({
        plan_code: planCode,
        billing_cycle: 'monthly',
        ...(promoCode.trim() ? { promo_code: promoCode.trim() } : {}),
      });
      setMsg(res.message);
      await loadAll();
      await refreshUser();
    } catch (e) {
      setErr(e instanceof ApiClientError ? e.message : 'Subscription failed.');
    }
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsg('');
    setErr('');
    try {
      const up = await uploadDocument(file, 'profile_pdf');
      await profilesApi.updateMyProfessionalProfile({ profile_pdf_path: up.filePath });
      setMsg('Premium PDF profile brochure uploaded!');
    } catch (error) {
      setErr(error instanceof ApiClientError ? error.message : 'Upload requires active Premium plan.');
    }
  };

  const Layout = user?.role === 'professional' ? ProfessionalLayout : BusinessLayout;

  return (
    <Layout>
      <div className="rp-page-head">
        <div>
          <h1>Membership, Promo Codes &amp; Billing</h1>
          <p>
            Active Plan:{' '}
            <strong>{billing.activeSubscription?.plan_name || 'Starter (Free)'}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <input
            value={promoCode}
            onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
            placeholder="Promo code (e.g. RIGHTPRO3M)"
            style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
          />
        </div>
      </div>

      {err && <div className="rp-alert rp-alert-error"><span>{err}</span></div>}
      {msg && <div className="rp-alert rp-alert-success"><span>{msg}</span></div>}

      {loading ? (
        <div className="rp-skeleton" />
      ) : (
        <>
          <div className="rp-cards-list" style={{ marginBottom: '24px' }}>
            {plans.map((plan) => (
              <div key={plan.id} className="rp-card-box" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <span className="rp-badge badge-gold">{plan.target_role}</span>
                <h3 style={{ margin: 0 }}>{plan.name}</h3>
                <strong style={{ fontSize: '1.5rem' }}>
                  ₹{Number(plan.price_monthly).toLocaleString('en-IN')}{' '}
                  <small style={{ fontWeight: 500, fontSize: '0.82rem', color: '#64748b' }}>/month</small>
                </strong>
                <ul style={{ paddingLeft: '18px', margin: '4px 0', fontSize: '0.84rem', color: '#334155', lineHeight: 1.6 }}>
                  {(plan.features || []).map((f) => <li key={f}>{f}</li>)}
                </ul>
                <button
                  type="button"
                  className={billing.activeSubscription?.plan_code === plan.code ? 'rp-btn-outline' : 'rp-btn-gold'}
                  style={{ marginTop: 'auto' }}
                  onClick={() => handleSubscribe(plan.code)}
                >
                  {billing.activeSubscription?.plan_code === plan.code ? 'Active Plan' : 'Select Plan'}
                </button>
              </div>
            ))}
          </div>

          {billing.activeSubscription?.can_upload_profile_pdf && (
            <div className="rp-card-box" style={{ marginBottom: '24px' }}>
              <h3 style={{ marginTop: 0 }}>Premium Feature: Upload PDF Profile / Brochure</h3>
              <input type="file" accept="application/pdf,.pdf" onChange={handlePdfUpload} />
            </div>
          )}

          <div className="rp-card-box rp-table-wrap" style={{ padding: 0 }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
              <h3 style={{ margin: 0 }}>Billing &amp; Transaction History</h3>
            </div>
            <table className="rp-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Base</th>
                  <th>Discount</th>
                  <th>Paid</th>
                  <th>Promo</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {billing.transactions.length === 0 ? (
                  <tr><td colSpan="7" style={{ textAlign: 'center', color: '#64748b' }}>No transactions yet.</td></tr>
                ) : (
                  billing.transactions.map((t) => (
                    <tr key={t.id}>
                      <td>{new Date(t.created_at).toLocaleDateString('en-IN')}</td>
                      <td>{t.description}</td>
                      <td>₹{Number(t.amount).toLocaleString('en-IN')}</td>
                      <td>₹{Number(t.discount_amount).toLocaleString('en-IN')}</td>
                      <td><strong>₹{Number(t.final_amount).toLocaleString('en-IN')}</strong></td>
                      <td>{t.promo_code || '—'}</td>
                      <td><span className="rp-badge badge-green">{t.status}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Layout>
  );
}
