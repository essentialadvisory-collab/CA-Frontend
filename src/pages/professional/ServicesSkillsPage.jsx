import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { profilesApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import GstPromptDialog from '../portal/GstPromptDialog';
import { useGstPrompt } from '../portal/gstPrompt';
import ProfessionalLayout from './ProfessionalLayout';
import { errorText, invalidate, skillsInDemand, useProData } from './proData';

const MAX_SKILLS = 30;

/** Editable copy of the profile fields this page manages. */
function formFrom(profile) {
  return {
    category_id: profile?.category_id ? String(profile.category_id) : '',
    services_description: profile?.services_description || '',
    skills: Array.isArray(profile?.services_skills) ? profile.services_skills : [],
    availability_status: profile?.availability_status || 'available',
  };
}

export default function ServicesSkillsPage() {
  const { user } = useAuth();
  const gst = useGstPrompt();
  const { profile, matches, loading, error, reload } = useProData(['profile', 'matches']);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(null);
  const [newSkill, setNewSkill] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let active = true;
    profilesApi
      .getCategories()
      .then((res) => {
        if (active) setCategories(res.categories || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Start editing from the loaded profile; later edits stay local until saved.
  const current = form || (profile ? formFrom(profile) : null);
  const update = (patch) => setForm({ ...(current || formFrom(profile)), ...patch });

  const has = (s) => current?.skills.some((x) => x.toLowerCase() === s.toLowerCase());
  const addSkill = (raw) => {
    const s = raw.trim().replace(/\s+/g, ' ');
    if (!s || !current || has(s) || current.skills.length >= MAX_SKILLS || s.length > 100) return;
    update({ skills: [...current.skills, s] });
  };
  const removeSkill = (s) => update({ skills: current.skills.filter((x) => x !== s) });

  const suggestions = [
    ...(Array.isArray(profile?.suggested_skills) ? profile.suggested_skills : []),
    ...skillsInDemand(matches, 12).map((d) => d.name),
  ].filter((s, i, arr) => current && !has(s) && arr.findIndex((x) => x.toLowerCase() === s.toLowerCase()) === i);

  const save = async (e) => {
    e.preventDefault();
    if (!current) return;
    setSaving(true);
    setNotice('');
    setSaveError('');
    try {
      await profilesApi.updateMyProfessionalProfile({
        ...(current.category_id ? { category_id: Number(current.category_id) } : {}),
        services_description: current.services_description.trim(),
        services_skills: current.skills,
        availability_status: current.availability_status,
      });
      invalidate('profile', 'matches');
      await reload();
      setForm(null);
      setNotice('Your services and skills are saved. New matches will use them.');
      gst.ask(user);
    } catch (err) {
      setSaveError(errorText(err, 'Could not save your changes.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProfessionalLayout>
      <section className="bp-hero">
        <div>
          <h1>My services &amp; skills</h1>
          <p>What you offer decides which requirements you are matched with.</p>
        </div>
      </section>

      {error && <div className="rp-alert rp-alert-error">{error}</div>}
      {notice && <div className="rp-alert rp-alert-success">{notice}</div>}
      {saveError && <div className="rp-alert rp-alert-error">{saveError}</div>}

      {loading ? (
        <div className="bp-skeleton-block" />
      ) : !current ? (
        <section className="bp-panel">
          <p className="bp-muted">
            Set up your professional profile first, then add your services and skills here.{' '}
            <Link to="/professional/profile">Open my profile</Link>
          </p>
        </section>
      ) : (
        <form onSubmit={save}>
          <section className="bp-panel">
            <div className="bp-panel-head">
              <div>
                <h2>Services</h2>
                <p>Your main practice area and how you describe your services to clients.</p>
              </div>
            </div>
            <div className="bp-form-grid">
              <label className="bp-field">
                <span>Main category</span>
                <select value={current.category_id} onChange={(e) => update({ category_id: e.target.value })}>
                  <option value="">Select a category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="bp-field">
                <span>Availability</span>
                <select
                  value={current.availability_status}
                  onChange={(e) => update({ availability_status: e.target.value })}
                >
                  <option value="available">Available for new work</option>
                  <option value="busy">Busy — limited capacity</option>
                  <option value="unavailable">Not taking new work</option>
                </select>
              </label>
            </div>
            <label className="bp-field">
              <span>
                Services you offer <small>(shown to clients)</small>
              </span>
              <textarea
                rows={5}
                maxLength={2000}
                value={current.services_description}
                onChange={(e) => update({ services_description: e.target.value })}
                placeholder="e.g. GST registration and returns, notice replies, ITC reconciliation and audits for SMEs."
              />
            </label>
          </section>

          <section className="bp-panel">
            <div className="bp-panel-head">
              <div>
                <h2>Skills</h2>
                <p>
                  {current.skills.length} of {MAX_SKILLS} added. Specific skills (like &quot;GST notice reply&quot;) match
                  better than broad ones.
                </p>
              </div>
            </div>
            <div className="pp-chips pp-chips-edit">
              {current.skills.length === 0 && <span className="bp-muted">No skills added yet.</span>}
              {current.skills.map((s) => (
                <span key={s} className="is-mine">
                  {s}
                  <button type="button" onClick={() => removeSkill(s)} aria-label={`Remove ${s}`}>
                    ✕
                  </button>
                </span>
              ))}
            </div>
            <div className="pp-add-skill">
              <input
                value={newSkill}
                maxLength={100}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill(newSkill);
                    setNewSkill('');
                  }
                }}
                placeholder="Type a skill and press Enter"
                aria-label="New skill"
              />
              <button
                type="button"
                className="rp-btn-outline"
                onClick={() => {
                  addSkill(newSkill);
                  setNewSkill('');
                }}
                disabled={!newSkill.trim() || current.skills.length >= MAX_SKILLS}
              >
                Add
              </button>
            </div>

            {suggestions.length > 0 && (
              <>
                <h3 className="bp-section-title">Suggested for you</h3>
                <p className="bp-muted bp-small">From your AI profile and the requirements you are matched with. Tap to add.</p>
                <div className="pp-chips">
                  {suggestions.slice(0, 16).map((s) => (
                    <button key={s} type="button" className="pp-chip-add" onClick={() => addSkill(s)}>
                      + {s}
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>

          <div className="bp-form-foot">
            {form && (
              <button type="button" className="rp-btn-outline" onClick={() => setForm(null)} disabled={saving}>
                Discard changes
              </button>
            )}
            <button type="submit" className="rp-btn-gold" disabled={saving || !form}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      )}
      <GstPromptDialog open={gst.open} onClose={gst.close} />
    </ProfessionalLayout>
  );
}
