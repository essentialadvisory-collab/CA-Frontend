import { useState } from 'react';
import { Link } from 'react-router-dom';
import { aiApi, authApi, uploadDocument, utilsApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import BusinessLayout from './BusinessLayout';
import GstPromptDialog from '../portal/GstPromptDialog';
import { useGstPrompt } from '../portal/gstPrompt';
import { errorText, formatDate } from './businessData';
import { Avatar } from './portalUi';
import { BusinessStrengthPanel } from './BusinessStrength';

const INDUSTRIES = [
  'Manufacturing',
  'Trading / Distribution',
  'Retail & E-commerce',
  'IT & Software',
  'Professional Services',
  'Real Estate & Construction',
  'Healthcare & Pharma',
  'Education',
  'Hospitality & Food',
  'Logistics & Transport',
  'Financial Services',
  'Media & Marketing',
  'Agriculture',
  'Startup',
  'Other',
];

const SIZES = ['Just me', '2–10 employees', '11–50 employees', '51–200 employees', '201–1000 employees', '1000+ employees'];

const PHOTO_STATUS = {
  pending: ['Active', 'green'],
  approved: ['Active', 'green'],
  rejected: ['Rejected — please upload a clear photo of yourself', 'red'],
};

const CONSTITUTIONS = [
  'Proprietorship',
  'Partnership Firm',
  'Limited Liability Partnership (LLP)',
  'Private Limited Company',
  'Public Limited Company',
  'One Person Company (OPC)',
  'Hindu Undivided Family (HUF)',
  'Trust / Society / Section 8',
  'Individual / Freelancer',
  'Other',
];

function fromUser(user) {
  return {
    business_constitution: user?.business_constitution || '',
    full_name: user?.full_name || '',
    designation: user?.designation || '',
    phone: user?.phone || '',
    company_name: user?.company_name || '',
    industry: user?.industry || '',
    company_size: user?.company_size || '',
    website: user?.website || '',
    business_activities: user?.business_activities || '',
    address: user?.address || '',
    pin_code: user?.pin_code || '',
    city: user?.city || '',
    state: user?.state || '',
  };
}

export default function BusinessProfilePage() {
  const { user, refreshUser } = useAuth();
  const gst = useGstPrompt();
  const [form, setForm] = useState(() => fromUser(user));
  const [saving, setSaving] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pinLoading, setPinLoading] = useState(false);
  const [message, setMessage] = useState({ ok: true, text: '' });
  const [aiNote, setAiNote] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const set = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
    setFieldErrors((fe) => ({ ...fe, [name]: undefined }));
    if (name === 'business_activities') setAiNote('');
  };

  const draftActivities = async () => {
    const raw = form.business_activities.trim();
    if (raw.length < 5) {
      setAiNote('Write a few words about what your company does (e.g. products, services, or customers), then click Draft with AI.');
      return;
    }
    setDrafting(true);
    setAiNote('');
    setFieldErrors((fe) => ({ ...fe, business_activities: undefined }));
    try {
      const res = await aiApi.draftBusinessActivities({
        text: raw,
        company_name: form.company_name.trim(),
        industry: form.industry,
        company_size: form.company_size,
      });
      if (res.draft) {
        setForm((f) => ({ ...f, business_activities: res.draft }));
        setAiNote(
          res.provider === 'nvidia'
            ? 'Drafted by RightPro AI. Review and edit as needed before saving.'
            : 'Polished from your notes. Review and edit as needed before saving.'
        );
      }
    } catch (err) {
      setAiNote(errorText(err, 'Could not draft right now. Please try again.'));
    } finally {
      setDrafting(false);
    }
  };

  // City and state come only from the PIN code, so locations are always consistent.
  const lookupPin = async (pin) => {
    if (!/^\d{6}$/.test(pin)) return;
    setPinLoading(true);
    try {
      const res = await utilsApi.lookupPincode(pin);
      setForm((f) => ({ ...f, city: res.city || '', state: res.state || '' }));
      if (!res.city) setFieldErrors((fe) => ({ ...fe, pin_code: ['We could not find this PIN code. Please check it.'] }));
    } catch {
      setForm((f) => ({ ...f, city: '', state: '' }));
      setFieldErrors((fe) => ({ ...fe, pin_code: ['We could not find this PIN code. Please check it.'] }));
    } finally {
      setPinLoading(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    // Location is the one mandatory part of the business profile.
    if (!/^\d{6}$/.test(form.pin_code) || !form.city.trim()) {
      setFieldErrors({ pin_code: ['Enter your 6-digit PIN code: city and state fill in automatically.'] });
      setMessage({ ok: false, text: 'Location is required: please enter a valid PIN code.' });
      return;
    }
    setSaving(true);
    setMessage({ ok: true, text: '' });
    setFieldErrors({});
    try {
      const payload = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, String(v).trim()]));
      const res = await authApi.updateProfile(payload);
      const fresh = await refreshUser();
      setMessage({ ok: true, text: res.message || 'Profile saved.' });
      gst.ask(fresh || user);
    } catch (err) {
      if (err.details) setFieldErrors(err.details);
      setMessage({ ok: false, text: errorText(err, 'Could not save your profile.') });
    } finally {
      setSaving(false);
    }
  };

  const uploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setMessage({ ok: false, text: 'Please upload a JPG or PNG photo.' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ ok: false, text: 'Photo is too large. The maximum size is 5 MB.' });
      return;
    }
    setUploading(true);
    try {
      const up = await uploadDocument(file, 'avatars');
      const res = await authApi.updateProfilePhoto(up.filePath);
      await refreshUser();
      setMessage({ ok: true, text: res.message });
    } catch (err) {
      setMessage({ ok: false, text: errorText(err, 'Photo upload failed.') });
    } finally {
      setUploading(false);
    }
  };

  const trust = user?.trust_score || { total: 0, max: 60, status: 'Unverified' };
  const [photoLabel, photoTone] = PHOTO_STATUS[user?.profile_photo_status] || ['No photo yet', 'grey'];
  const err = (name) => (fieldErrors[name] ? <span className="bp-field-error">{[].concat(fieldErrors[name])[0]}</span> : null);

  return (
    <BusinessLayout>
      <section className="bp-profile-card">
        <div className="bp-profile-photo">
          <Avatar user={user} size={88} />
          <label className={`bp-photo-btn ${uploading ? 'is-busy' : ''}`}>
            <input type="file" accept="image/jpeg,image/png" onChange={uploadPhoto} disabled={uploading} />
            {uploading ? 'Uploading…' : user?.profile_photo_path ? 'Change photo' : 'Upload photo'}
          </label>
        </div>
        <div className="bp-profile-info">
          <h1>{user?.full_name}</h1>
          <p>
            {[user?.designation, user?.company_name].filter(Boolean).join(' · ') || 'Add your company details below'}
          </p>
          <div className="bp-profile-meta">
            <span>@{user?.username}</span>
            <span>★ {Number(user?.rating_avg ?? 3).toFixed(1)} rating</span>
            <span>Member since {formatDate(user?.created_at)}</span>
          </div>
          <div className="bp-profile-meta">
            <span className={`bp-pill bp-pill-${photoTone}`}>Photo: {photoLabel}</span>
            <span className="bp-pill bp-pill-blue">
              Trust: {trust.status} ({trust.total}/{trust.max})
            </span>
          </div>
          <p className="bp-muted bp-small">
            Use a clear photo of yourself. Visiting cards and logos are not allowed. Photos appear immediately after AI check.
          </p>
        </div>
      </section>

      {message.text && <div className={`rp-alert ${message.ok ? 'rp-alert-success' : 'rp-alert-error'}`}>{message.text}</div>}

      <BusinessStrengthPanel user={user} />

      <form className="bp-form" onSubmit={save} noValidate>
        <section className="bp-panel">
          <div className="bp-panel-head">
            <div>
              <h2>Company details</h2>
              <p>Professionals see this when they review your requirements.</p>
            </div>
          </div>
          <div className="bp-form-grid">
            <label className="bp-field">
              Company / business name
              <input value={form.company_name} maxLength={150} onChange={(e) => set('company_name', e.target.value)} placeholder="e.g. Mehta Industries Pvt Ltd" />
              {err('company_name')}
            </label>
            <label className="bp-field">
              Business constitution
              <select value={form.business_constitution} onChange={(e) => set('business_constitution', e.target.value)}>
                <option value="">Select constitution</option>
                {CONSTITUTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="bp-field">
              Industry
              <select value={form.industry} onChange={(e) => set('industry', e.target.value)}>
                <option value="">Select industry</option>
                {INDUSTRIES.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </label>
            <label className="bp-field">
              Company size
              <select value={form.company_size} onChange={(e) => set('company_size', e.target.value)}>
                <option value="">Select size</option>
                {SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="bp-field">
              <span>Website <small>(optional)</small></span>
              <input value={form.website} maxLength={200} onChange={(e) => set('website', e.target.value)} placeholder="www.example.com" />
              {err('website')}
            </label>
            <div className="bp-field bp-span-2">
              <div className="bp-field-top">
                <label htmlFor="bp-business-activities">
                  Business activities <small>(optional)</small>
                </label>
                <button
                  type="button"
                  className="bp-ai-draft-btn"
                  onClick={draftActivities}
                  disabled={drafting}
                >
                  {drafting ? 'Drafting…' : form.business_activities.trim().length >= 5 ? '✨ Draft with AI' : '✨ AI Draft'}
                </button>
              </div>
              <p className="bp-activities-note">
                Optional — this is shown to service providers so they know your company better and can quote accordingly.
              </p>
              <textarea
                id="bp-business-activities"
                rows={4}
                maxLength={2000}
                value={form.business_activities}
                onChange={(e) => set('business_activities', e.target.value)}
                placeholder="Write a quick note (e.g. We manufacture auto parts in Pune and sell to B2B OEMs across India) and click Draft with AI to polish it."
              />
              <div className="bp-field-foot">
                <span className="bp-muted bp-small">{aiNote}</span>
                <span className="bp-char-count">{form.business_activities.length}/2000</span>
              </div>
              {err('business_activities')}
            </div>
          </div>
        </section>

        <section className="bp-panel">
          <div className="bp-panel-head">
            <div>
              <h2>Contact person</h2>
              <p>Your email ({user?.email}) comes from sign-up and can&apos;t be changed here.</p>
            </div>
          </div>
          <div className="bp-form-grid">
            <label className="bp-field">
              Full name
              <input value={form.full_name} maxLength={120} onChange={(e) => set('full_name', e.target.value)} required />
              {err('full_name')}
            </label>
            <label className="bp-field">
              <span>Designation <small>(optional)</small></span>
              <input value={form.designation} maxLength={100} onChange={(e) => set('designation', e.target.value)} placeholder="e.g. Founder, Finance Head" />
            </label>
            <label className="bp-field">
              Mobile number
              <input value={form.phone} maxLength={20} inputMode="tel" onChange={(e) => set('phone', e.target.value)} placeholder="10-digit mobile" />
              {err('phone')}
            </label>
          </div>
        </section>

        <section className="bp-panel">
          <div className="bp-panel-head">
            <div>
              <h2>Location <span className="bp-required">Required</span></h2>
              <p>Enter your PIN code and we fill in the city and state.</p>
            </div>
          </div>
          <div className="bp-form-grid">
            <label className="bp-field">
              PIN code *
              <input
                aria-label="PIN code"
                required
                value={form.pin_code}
                maxLength={6}
                inputMode="numeric"
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, '');
                  set('pin_code', v);
                  if (v.length === 6) lookupPin(v);
                }}
                placeholder="e.g. 400001"
              />
              {pinLoading && <span className="bp-muted bp-small">Finding city…</span>}
              {err('pin_code')}
            </label>
            <label className="bp-field">
              City <small>(from PIN code)</small>
              <input value={form.city} readOnly aria-label="City" placeholder="Fills in from PIN code" />
            </label>
            <label className="bp-field">
              State <small>(from PIN code)</small>
              <input value={form.state} readOnly aria-label="State" placeholder="Fills in from PIN code" />
            </label>
            <label className="bp-field bp-span-2">
              <span>Office address <small>(optional)</small></span>
              <input value={form.address} maxLength={300} onChange={(e) => set('address', e.target.value)} />
            </label>
          </div>
        </section>

        <div className="bp-form-foot">
          <span className="bp-muted bp-small">
            PAN / GSTIN, password and notification settings are in <Link to="/settings">Settings</Link>.
          </span>
          <button type="submit" className="rp-btn-gold" disabled={saving}>
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>
      <GstPromptDialog open={gst.open} onClose={gst.close} />
    </BusinessLayout>
  );
}
