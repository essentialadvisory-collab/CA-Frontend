import { useEffect, useState } from 'react';
import { adminApi, ApiClientError } from '../../lib/api';
import AdminLayout from './AdminLayout';

const STATE_BADGE = {
  active: ['Active', 'badge-green'],
  scheduled: ['Starts later', 'badge-navy'],
  expired: ['Expired', 'badge-amber'],
  used_up: ['Limit reached', 'badge-amber'],
  inactive: ['Turned off', 'badge-navy'],
};
const EMPTY = {
  code: '',
  description: '',
  discount_type: 'percent',
  discount_value: '',
  max_uses: '',
  first_time_only: false,
  starts_at: '',
  expires_at: '',
  is_active: true,
};

// <input type="datetime-local"> works in local time; the API takes ISO with offset.
const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const fromLocalInput = (v) => (v ? new Date(v).toISOString() : null);
const fmt = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
const discountText = (p) =>
  p.discount_type === 'percent'
    ? `${Number(p.discount_value)}% off`
    : p.discount_type === 'free_months'
      ? `${Number(p.discount_value)} month${Number(p.discount_value) === 1 ? '' : 's'} free`
      : `₹${Number(p.discount_value).toLocaleString('en-IN')} off`;

function firstFieldError(err) {
  const d = err?.details;
  if (d && typeof d === 'object') {
    const first = Object.values(d).find((v) => Array.isArray(v) && v.length);
    if (first) return first[0];
  }
  return err instanceof ApiClientError ? err.message : 'Something went wrong.';
}

export default function AdminPromoCodesPage() {
  const [codes, setCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [form, setForm] = useState(null); // null = closed; { ...fields, id? }
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    adminApi
      .getPromoCodes()
      .then((res) => active && setCodes(res.promo_codes || []))
      .catch((err) => active && setErrorMsg(firstFieldError(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const openNew = () => {
    setFormError('');
    setForm({ ...EMPTY });
  };
  const openEdit = (p) => {
    setFormError('');
    setForm({
      id: p.id,
      code: p.code,
      description: p.description || '',
      discount_type: p.discount_type,
      discount_value: String(Number(p.discount_value)),
      max_uses: p.max_uses ?? '',
      first_time_only: Boolean(p.first_time_only),
      starts_at: toLocalInput(p.starts_at),
      expires_at: toLocalInput(p.expires_at),
      is_active: Boolean(p.is_active),
    });
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    const payload = {
      code: form.code.trim(),
      description: form.description.trim(),
      discount_type: form.discount_type,
      discount_value: Number(form.discount_value),
      max_uses: form.max_uses === '' ? null : Number(form.max_uses),
      first_time_only: form.first_time_only,
      starts_at: fromLocalInput(form.starts_at),
      expires_at: fromLocalInput(form.expires_at),
      is_active: form.is_active,
    };
    try {
      const res = form.id ? await adminApi.updatePromoCode(form.id, payload) : await adminApi.createPromoCode(payload);
      const saved = res.promo_code;
      setCodes((list) => (form.id ? list.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...list]));
      setSuccessMsg(`Promo code ${saved.code} ${form.id ? 'updated' : 'created'}.`);
      setForm(null);
    } catch (err) {
      setFormError(firstFieldError(err));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (p) => {
    setErrorMsg('');
    try {
      const res = await adminApi.updatePromoCode(p.id, { is_active: !p.is_active });
      setCodes((list) => list.map((c) => (c.id === p.id ? res.promo_code : c)));
      setSuccessMsg(`${p.code} turned ${p.is_active ? 'off' : 'on'}.`);
    } catch (err) {
      setErrorMsg(firstFieldError(err));
    }
  };

  return (
    <AdminLayout>
      <div className="rp-page-head">
        <div>
          <h1>Promo Codes</h1>
          <p>Create discount codes for memberships, set when they are valid and how many times they can be used.</p>
        </div>
        <button type="button" className="rp-btn-gold" onClick={openNew}>
          + New promo code
        </button>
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
      ) : codes.length === 0 ? (
        <div className="rp-card-box">No promo codes yet. Create the first one.</div>
      ) : (
        <div className="rp-card-box rp-table-wrap" style={{ padding: 0 }}>
          <table className="rp-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Discount</th>
                <th>Valid from</th>
                <th>Valid until</th>
                <th>Used</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {codes.map((p) => {
                const [label, badge] = STATE_BADGE[p.state] || [p.state, 'badge-navy'];
                return (
                  <tr key={p.id}>
                    <td>
                      <strong className="adm-code">{p.code}</strong>
                      {p.description && <div className="adm-fu-sub">{p.description}</div>}
                      {p.first_time_only && <div className="adm-fu-sub">First-time members only</div>}
                    </td>
                    <td>{discountText(p)}</td>
                    <td>{fmt(p.starts_at)}</td>
                    <td>{p.expires_at ? fmt(p.expires_at) : 'No end date'}</td>
                    <td>
                      {p.used_count}
                      {p.max_uses ? ` / ${p.max_uses}` : ''}
                    </td>
                    <td>
                      <span className={`rp-badge ${badge}`}>{label}</span>
                    </td>
                    <td>
                      <div className="adm-row-actions">
                      <button type="button" className="rp-btn-outline" onClick={() => openEdit(p)}>
                        Edit
                      </button>
                      <button type="button" className={p.is_active ? 'rp-btn-outline' : 'rp-btn-navy'} onClick={() => toggle(p)}>
                        {p.is_active ? 'Turn off' : 'Turn on'}
                      </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {form && (
        <div className="rp-modal-backdrop" role="dialog" aria-modal="true" aria-label={form.id ? 'Edit promo code' : 'New promo code'}>
          <form className="rp-modal-card adm-form" style={{ maxWidth: 560 }} onSubmit={save}>
            <h2>{form.id ? `Edit ${form.code}` : 'New promo code'}</h2>
            {formError && (
              <div className="rp-alert rp-alert-error" role="alert">
                <span>{formError}</span>
              </div>
            )}
            <div className="adm-form-grid">
              <label>
                Code
                <input value={form.code} onChange={(e) => set('code', e.target.value.toUpperCase())} placeholder="e.g. DIWALI20" required maxLength={40} />
              </label>
              <label>
                Discount type
                <select value={form.discount_type} onChange={(e) => set('discount_type', e.target.value)}>
                  <option value="percent">Percentage off</option>
                  <option value="flat">Flat ₹ off</option>
                  <option value="free_months">Free months</option>
                </select>
              </label>
              <label>
                {form.discount_type === 'percent' ? 'Percent (%)' : form.discount_type === 'flat' ? 'Amount (₹)' : 'Months'}
                <input
                  type="number"
                  min="1"
                  step={form.discount_type === 'flat' ? '1' : '1'}
                  value={form.discount_value}
                  onChange={(e) => set('discount_value', e.target.value)}
                  required
                />
              </label>
              <label>
                Usage limit
                <input type="number" min="1" value={form.max_uses} onChange={(e) => set('max_uses', e.target.value)} placeholder="No limit" />
              </label>
              <label>
                Valid from
                <input type="datetime-local" value={form.starts_at} onChange={(e) => set('starts_at', e.target.value)} />
              </label>
              <label>
                Valid until
                <input type="datetime-local" value={form.expires_at} onChange={(e) => set('expires_at', e.target.value)} />
              </label>
              <label className="adm-span-2">
                Description (internal)
                <input value={form.description} onChange={(e) => set('description', e.target.value)} maxLength={255} placeholder="e.g. Diwali campaign for new members" />
              </label>
              <label className="adm-check">
                <input type="checkbox" checked={form.first_time_only} onChange={(e) => set('first_time_only', e.target.checked)} />
                Only for first-time paid members
              </label>
              <label className="adm-check">
                <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
                Active
              </label>
            </div>
            <p className="adm-fu-sub">Leave "Valid from" empty to start now, and "Valid until" empty for no end date. Each user can use a code once.</p>
            <div className="adm-modal-actions">
              <button type="button" className="rp-btn-outline" onClick={() => setForm(null)}>
                Cancel
              </button>
              <button type="submit" className="rp-btn-gold" disabled={saving}>
                {saving ? 'Saving…' : form.id ? 'Save changes' : 'Create code'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
