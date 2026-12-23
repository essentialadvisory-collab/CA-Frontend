import { useEffect, useState } from 'react';
import {
  ApiClientError,
  getSignedDocumentUrl,
  profilesApi,
  uploadDocument,
} from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import ProfessionalLayout from './ProfessionalLayout';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

function KycBadge({ status }) {
  if (status === 'approved') {
    return <span className="rp-badge badge-green">Verified / Approved</span>;
  }
  if (status === 'rejected') {
    return <span className="rp-badge badge-red">Rejected</span>;
  }
  return <span className="rp-badge badge-amber">Pending Review</span>;
}

export default function ProfileKycPage() {
  const { refreshUser } = useAuth();
  const [categories, setCategories] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);

  const [form, setForm] = useState({
    category_id: '',
    qualification: '',
    experience_years: 0,
    city: '',
    availability_status: 'available',
    bio: '',
  });

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const [catRes, profRes] = await Promise.all([
          profilesApi.getCategories(),
          profilesApi.getMyProfessionalProfile(),
        ]);

        if (!active) return;
        setCategories(catRes.categories || []);
        const p = profRes.profile;
        setProfile(p);
        setForm({
          category_id: p?.category_id ? String(p.category_id) : '',
          qualification: p?.qualification || '',
          experience_years: p?.experience_years ?? 0,
          city: p?.city || '',
          availability_status: p?.availability_status || 'available',
          bio: p?.bio || '',
        });
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof ApiClientError ? err.message : 'Failed to load profile.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setErrorMsg('');
    setSuccessMsg('');
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrorMsg('Invalid file type. Only PDF, JPG, and PNG files are allowed.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setErrorMsg('File is too large. Maximum allowed size is 5 MB.');
      e.target.value = '';
      return;
    }
    setSelectedFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      let kyc_document_path = profile?.kyc_document_path || undefined;
      if (selectedFile) {
        const uploaded = await uploadDocument(selectedFile, 'kyc');
        kyc_document_path = uploaded.filePath;
      }

      const payload = {
        ...(form.category_id ? { category_id: Number(form.category_id) } : {}),
        ...(form.qualification.trim() ? { qualification: form.qualification.trim() } : {}),
        experience_years: Number(form.experience_years) || 0,
        ...(form.city.trim() ? { city: form.city.trim() } : {}),
        availability_status: form.availability_status,
        ...(form.bio.trim() ? { bio: form.bio.trim() } : {}),
        ...(kyc_document_path ? { kyc_document_path } : {}),
      };

      const res = await profilesApi.updateMyProfessionalProfile(payload);
      setProfile(res.profile);
      setSelectedFile(null);
      await refreshUser();
      setSuccessMsg('Profile and KYC details updated successfully.');
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Unable to save profile. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProfessionalLayout>
      <div className="rp-page-head">
        <div>
          <h1>Profile &amp; KYC Verification</h1>
          <p>Keep your practice details and verification documents up to date to receive leads.</p>
        </div>
        {profile && <KycBadge status={profile.kyc_status} />}
      </div>

      {profile?.kyc_status === 'rejected' && profile?.kyc_remarks && (
        <div className="rp-alert rp-alert-error" role="alert">
          <span>
            <strong>KYC Rejected:</strong> {profile.kyc_remarks}
          </span>
        </div>
      )}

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
        <form className="rp-card-box" onSubmit={handleSubmit}>
          <div className="rp-form-grid">
            <div className="rp-form-field">
              <label htmlFor="category_id">Service Category</label>
              <select
                id="category_id"
                name="category_id"
                value={form.category_id}
                onChange={handleChange}
                required
              >
                <option value="">Select a category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="rp-form-field">
              <label htmlFor="qualification">Qualification</label>
              <input
                id="qualification"
                name="qualification"
                type="text"
                value={form.qualification}
                onChange={handleChange}
                placeholder="e.g. Chartered Accountant (FCA)"
              />
            </div>

            <div className="rp-form-field">
              <label htmlFor="experience_years">Years of Experience</label>
              <input
                id="experience_years"
                name="experience_years"
                type="number"
                min="0"
                max="60"
                value={form.experience_years}
                onChange={handleChange}
              />
            </div>

            <div className="rp-form-field">
              <label htmlFor="city">City</label>
              <input
                id="city"
                name="city"
                type="text"
                value={form.city}
                onChange={handleChange}
                placeholder="e.g. Mumbai"
              />
            </div>

            <div className="rp-form-field">
              <label htmlFor="availability_status">Availability Status</label>
              <select
                id="availability_status"
                name="availability_status"
                value={form.availability_status}
                onChange={handleChange}
              >
                <option value="available">Available</option>
                <option value="busy">Busy</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </div>

            <div className="rp-form-field">
              <label htmlFor="kyc_doc">KYC Document (PDF, JPG, PNG — max 5 MB)</label>
              <input
                id="kyc_doc"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={handleFileChange}
              />
              {profile?.kyc_document_path && (
                <button
                  type="button"
                  className="rp-btn-outline"
                  style={{ marginTop: '6px', width: 'fit-content' }}
                  onClick={() => getSignedDocumentUrl(profile.kyc_document_path)}
                >
                  View Uploaded KYC Document
                </button>
              )}
            </div>

            <div className="rp-form-field full-span">
              <label htmlFor="bio">Professional Bio</label>
              <textarea
                id="bio"
                name="bio"
                rows="4"
                value={form.bio}
                onChange={handleChange}
                placeholder="Describe your areas of expertise, industries served, and key credentials..."
              />
            </div>
          </div>

          <div style={{ marginTop: '22px', display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="rp-btn-gold" disabled={saving}>
              {saving ? 'Saving Profile...' : 'Save Profile & Submit KYC'}
            </button>
          </div>
        </form>
      )}
    </ProfessionalLayout>
  );
}
