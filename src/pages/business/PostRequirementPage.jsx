import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ApiClientError,
  profilesApi,
  requirementsApi,
  uploadDocument,
} from '../../lib/api';
import BusinessLayout from './BusinessLayout';
import './PostRequirement.css';

const STEPS = [
  { id: 1, title: 'Describe Requirement', desc: 'Tell us what you need' },
  { id: 2, title: 'Suggested Skills', desc: 'Review & confirm skills' },
  { id: 3, title: 'Project Details', desc: 'Time, validity & budget' },
  { id: 4, title: 'Additional Details', desc: 'Preferences & location' },
  { id: 5, title: 'Final Proposal', desc: 'Review & post requirement' },
];

const BUDGET_PRESETS = [
  { label: '₹10,000 – ₹25,000', min: 10000, max: 25000 },
  { label: '₹25,000 – ₹50,000', min: 25000, max: 50000 },
  { label: '₹50,000 – ₹1,00,000', min: 50000, max: 100000 },
  { label: '₹1,00,000 – ₹2,50,000', min: 100000, max: 250000 },
];

const DEFAULT_SKILLS = [
  'GST Advisory',
  'GST Notice & Reply',
  'GST Audit',
  'GST Registration',
  'GST Refund',
  'GST Compliance',
  'Indirect Tax Litigation',
  'Representation before Department',
];

const DRAFT_KEY = 'rightpro_req_draft';
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

export default function PostRequirementPage() {
  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState([]);
  const [analysing, setAnalysing] = useState(false);
  const [listening, setListening] = useState(false);
  const [aiProvider, setAiProvider] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [draftMsg, setDraftMsg] = useState('');
  const [successInfo, setSuccessInfo] = useState(null);
  const [customSkill, setCustomSkill] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const [form, setForm] = useState(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore invalid draft
    }
    return {
      category_id: '',
      title: '',
      description: '',
      document_path: '',
      document_name: '',
      all_skills: DEFAULT_SKILLS,
      suggested_skills: ['GST Advisory', 'GST Notice & Reply', 'GST Audit'],
      project_type: 'One-time Project',
      budget_preset: '₹50,000 – ₹1,00,000',
      expected_start_date: '',
      expected_completion_date: '',
      scope_of_work: '',
      work_mode: 'Online',
      city: 'Mumbai, Maharashtra',
      industry: 'Manufacturing',
      urgency: 'normal',
      additional_info: '',
    };
  });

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

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrorMsg('');
    setDraftMsg('');
  };

  const handleSaveDraft = () => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
    setDraftMsg('Draft saved locally.');
  };

  const handleDocUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrorMsg('Only PDF, JPG, and PNG files are allowed.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setErrorMsg('File is too large. Maximum allowed size is 5 MB.');
      return;
    }
    setUploading(true);
    try {
      const res = await uploadDocument(file, 'requirements');
      setForm((prev) => ({
        ...prev,
        document_path: res.filePath,
        document_name: res.fileName,
      }));
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Document upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAnalyseAndNext = async () => {
    if (form.description.trim().length < 10) {
      setErrorMsg('Please describe your requirement (at least 10 characters).');
      return;
    }
    setAnalysing(true);
    setErrorMsg('');
    try {
      const res = await requirementsApi.analyseRequirement(form.description);
      const suggested = res.suggestedSkills || DEFAULT_SKILLS;
      setAiProvider(res.provider || '');
      const matchedCat = categories.find((c) => c.slug === res.suggestedCategorySlug);
      setForm((prev) => ({
        ...prev,
        category_id: prev.category_id || (matchedCat ? String(matchedCat.id) : categories[0]?.id ? String(categories[0].id) : ''),
        title: prev.title.trim() || prev.description.trim().slice(0, 80),
        all_skills: Array.from(new Set([...suggested, ...prev.all_skills])),
        suggested_skills: suggested.slice(0, 3),
      }));
      setStep(2);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to analyse requirement.');
    } finally {
      setAnalysing(false);
    }
  };

  const handleRecordVoice = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg('Voice recording is not supported in this browser. Please type your requirement.');
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    setListening(true);
    setErrorMsg('');

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        updateField(
          'description',
          form.description ? `${form.description} ${transcript}` : transcript
        );
      }
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const toggleSkill = (skill) => {
    setForm((prev) => {
      const exists = prev.suggested_skills.includes(skill);
      return {
        ...prev,
        suggested_skills: exists
          ? prev.suggested_skills.filter((s) => s !== skill)
          : [...prev.suggested_skills, skill],
      };
    });
  };

  const addOtherSkill = () => {
    const trimmed = customSkill.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      all_skills: prev.all_skills.includes(trimmed) ? prev.all_skills : [...prev.all_skills, trimmed],
      suggested_skills: prev.suggested_skills.includes(trimmed)
        ? prev.suggested_skills
        : [...prev.suggested_skills, trimmed],
    }));
    setCustomSkill('');
  };

  const handleSubmit = async () => {
    if (!confirmed) {
      setErrorMsg('Please confirm that the information is correct and agree to the Terms & Conditions.');
      return;
    }
    const categoryIdNum = Number(form.category_id || categories[0]?.id);
    if (!categoryIdNum) {
      setErrorMsg('Please select a service category.');
      return;
    }
    const preset = BUDGET_PRESETS.find((b) => b.label === form.budget_preset) || BUDGET_PRESETS[2];

    setSubmitting(true);
    setErrorMsg('');
    try {
      const payload = {
        category_id: categoryIdNum,
        title: (form.title || form.description).trim().slice(0, 200),
        description: form.description.trim(),
        city: form.city.trim() || undefined,
        budget_min: preset.min,
        budget_max: preset.max,
        urgency: form.urgency,
        ...(form.document_path ? { document_path: form.document_path } : {}),
        suggested_skills: form.suggested_skills,
        project_type: form.project_type,
        ...(form.expected_start_date ? { expected_start_date: form.expected_start_date } : {}),
        ...(form.expected_completion_date
          ? { expected_completion_date: form.expected_completion_date }
          : {}),
        ...(form.scope_of_work.trim() ? { scope_of_work: form.scope_of_work.trim() } : {}),
        work_mode: form.work_mode,
        industry: form.industry,
        ...(form.additional_info.trim() ? { additional_info: form.additional_info.trim() } : {}),
      };

      const res = await requirementsApi.createRequirement(payload);
      localStorage.removeItem(DRAFT_KEY);
      setSuccessInfo({
        matchedCount: res.matchedCount ?? 0,
        title: res.requirement?.title || payload.title,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Failed to post requirement. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BusinessLayout>
      {step === 1 && (
        <div className="sr-hero-head">
          <div>
            <h1>
              Tell us what you need, we&apos;ll find
              <br />
              the <span>right professional</span> for you.
            </h1>
            <p>Describe your requirement in your own words. You can also upload audio or documents.</p>
          </div>
          <div className="sr-secure-pill">
            <strong>100% Secure</strong>
            Your information is safe with us.
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rp-alert rp-alert-error" role="alert">
          <span>{errorMsg}</span>
        </div>
      )}

      {draftMsg && (
        <div className="rp-alert rp-alert-success" role="status">
          <span>{draftMsg}</span>
        </div>
      )}

      {successInfo ? (
        <div className="sr-main-card" style={{ textAlign: 'center', padding: '42px 24px' }}>
          <h2>Requirement Posted Successfully!</h2>
          <p className="sr-sub">
            &ldquo;{successInfo.title}&rdquo; is now live and{' '}
            <strong>{successInfo.matchedCount}</strong> verified professional(s) were automatically
            matched.
          </p>
          <Link to="/business/dashboard" className="rp-btn-gold">
            Go to My Requirements →
          </Link>
        </div>
      ) : (
        <div className={`sr-layout ${step === 1 ? 'has-summary' : ''}`}>
          {/* Left Stepper */}
          <aside>
            <div className="sr-side-card">
              {STEPS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  className={`sr-step-btn ${step === s.id ? 'is-active' : step > s.id ? 'is-done' : ''}`}
                >
                  <span className="sr-step-num">{step > s.id ? '✓' : s.id}</span>
                  <span>
                    <strong>{s.title}</strong>
                    <small>{s.desc}</small>
                  </span>
                </button>
              ))}
            </div>

            <div className="sr-side-card" style={{ textAlign: 'center' }}>
              <strong style={{ display: 'block', fontSize: '0.9rem', marginBottom: '4px' }}>
                Need Help?
              </strong>
              <p style={{ margin: '0 0 12px', fontSize: '0.78rem', color: '#64748b' }}>
                Our support team is here to assist you.
              </p>
              <a href="mailto:support@rightpro.co" className="rp-btn-outline" style={{ width: '100%' }}>
                Contact Support
              </a>
            </div>
          </aside>

          {/* Center Form */}
          <section className="sr-main-card">
            {step === 1 && (
              <>
                <h2>1. Describe Your Requirement</h2>
                <p className="sr-sub">Describe your requirement in your own words.</p>

                <div className="rp-form-grid" style={{ marginBottom: '14px' }}>
                  <div className="rp-form-field">
                    <label htmlFor="sr_category">Service Category</label>
                    <select
                      id="sr_category"
                      value={form.category_id}
                      onChange={(e) => updateField('category_id', e.target.value)}
                    >
                      <option value="">Auto-detect or select category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="sr_title">Requirement Title</label>
                    <input
                      id="sr_title"
                      value={form.title}
                      onChange={(e) => updateField('title', e.target.value)}
                      placeholder="e.g. GST Notice Representation"
                    />
                  </div>
                </div>

                <div className="rp-form-field">
                  <textarea
                    rows="4"
                    maxLength={2000}
                    value={form.description}
                    onChange={(e) => updateField('description', e.target.value)}
                    placeholder="e.g. I have received a GST notice and need a CA who can represent us before the department."
                  />
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8', textAlign: 'right' }}>
                    {form.description.length}/2000
                  </span>
                </div>

                <div className="sr-media-grid">
                  <div className="sr-media-box">
                    <strong>Record Audio</strong>
                    <small>Explain your requirement using your voice</small>
                    <button
                      type="button"
                      className="rp-btn-outline"
                      onClick={handleRecordVoice}
                      disabled={listening}
                    >
                      {listening ? 'Listening...' : 'Record Now'}
                    </button>
                  </div>
                  <div className="sr-media-box">
                    <strong>Upload Document</strong>
                    <small>Upload notice or any relevant document (PDF, JPG, PNG)</small>
                    <label className="rp-btn-outline" style={{ cursor: 'pointer' }}>
                      {uploading ? 'Uploading...' : form.document_name ? 'Change File' : 'Upload File'}
                      <input
                        type="file"
                        hidden
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        onChange={handleDocUpload}
                      />
                    </label>
                    {form.document_name && (
                      <div style={{ marginTop: '6px', fontSize: '0.74rem', color: '#166534' }}>
                        ✓ {form.document_name}
                      </div>
                    )}
                  </div>
                  <div className="sr-media-box">
                    <strong>Upload Audio</strong>
                    <small>Upload audio file (MP3, WAV, M4A)</small>
                    <button type="button" className="rp-btn-outline" disabled>
                      Audio Coming Soon
                    </button>
                  </div>
                </div>

                <div className="sp-ai-callout" style={{ marginTop: '16px' }}>
                  <strong>We use AI to understand your requirement</strong>
                  Our AI will analyse your input and suggest the most relevant skills and details.
                </div>

                <div className="sr-footer">
                  <button type="button" className="rp-btn-outline" onClick={handleSaveDraft}>
                    Save Draft
                  </button>
                  <button
                    type="button"
                    className="rp-btn-navy"
                    onClick={handleAnalyseAndNext}
                    disabled={analysing || uploading}
                  >
                    {analysing ? 'Analysing...' : 'Analyse Requirement →'}
                  </button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h2>2. Suggested Skills</h2>
                <p className="sr-sub">
                  Based on your requirement, we recommend the following skills. You can edit, add or remove.
                </p>

                <div className="sr-skills-grid">
                  {form.all_skills.map((skill) => {
                    const selected = form.suggested_skills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleSkill(skill)}
                        className={`sr-skill-check ${selected ? 'is-selected' : ''}`}
                      >
                        <span>{selected ? '☑' : '☐'}</span>
                        <span>{skill}</span>
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                  <input
                    type="text"
                    value={customSkill}
                    onChange={(e) => setCustomSkill(e.target.value)}
                    placeholder="Add other skill..."
                    style={{
                      flex: 1,
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                    }}
                  />
                  <button type="button" className="rp-btn-outline" onClick={addOtherSkill}>
                    + Add Other Skill
                  </button>
                </div>

                <div className="sp-ai-callout" style={{ background: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <strong>
                    AI Suggestion {aiProvider === 'nvidia' ? '• Powered by RightPro AI' : ''}
                  </strong>
                  These skills are suggested using AI based on your requirement description.
                </div>

                <div className="sr-footer">
                  <button type="button" className="rp-btn-outline" onClick={() => setStep(1)}>
                    ← Back
                  </button>
                  <button type="button" className="rp-btn-navy" onClick={() => setStep(3)}>
                    Save &amp; Continue →
                  </button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h2>3. Project Details</h2>
                <p className="sr-sub">Provide key details for your project.</p>

                <div className="rp-form-grid">
                  <div className="rp-form-field">
                    <label htmlFor="project_type">Project Type *</label>
                    <select
                      id="project_type"
                      value={form.project_type}
                      onChange={(e) => updateField('project_type', e.target.value)}
                    >
                      <option value="One-time Project">One-time Project</option>
                      <option value="Ongoing Retainer">Ongoing Retainer</option>
                      <option value="Consultation">Consultation</option>
                    </select>
                  </div>

                  <div className="rp-form-field">
                    <label htmlFor="budget_preset">Estimated Budget (₹) *</label>
                    <select
                      id="budget_preset"
                      value={form.budget_preset}
                      onChange={(e) => updateField('budget_preset', e.target.value)}
                    >
                      {BUDGET_PRESETS.map((b) => (
                        <option key={b.label} value={b.label}>
                          {b.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rp-form-field">
                    <label htmlFor="start_date">Expected Start Date</label>
                    <input
                      id="start_date"
                      type="date"
                      value={form.expected_start_date}
                      onChange={(e) => updateField('expected_start_date', e.target.value)}
                    />
                  </div>

                  <div className="rp-form-field">
                    <label htmlFor="completion_date">Expected Completion Date</label>
                    <input
                      id="completion_date"
                      type="date"
                      value={form.expected_completion_date}
                      onChange={(e) => updateField('expected_completion_date', e.target.value)}
                    />
                  </div>

                  <div className="rp-form-field full-span">
                    <label htmlFor="scope_of_work">Scope of Work / Deliverables</label>
                    <textarea
                      id="scope_of_work"
                      rows="4"
                      maxLength={1000}
                      value={form.scope_of_work}
                      onChange={(e) => updateField('scope_of_work', e.target.value)}
                      placeholder="e.g. Review of GST notice, preparation of reply, representation before department, co-ordination and follow-up till closure."
                    />
                  </div>
                </div>

                <div className="sr-footer">
                  <button type="button" className="rp-btn-outline" onClick={() => setStep(2)}>
                    ← Back
                  </button>
                  <button type="button" className="rp-btn-navy" onClick={() => setStep(4)}>
                    Save &amp; Continue →
                  </button>
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <h2>4. Additional Details</h2>
                <p className="sr-sub">Add your preferences to get the right professional match.</p>

                <div className="rp-form-grid">
                  <div className="rp-form-field">
                    <label>Preferred Mode of Work *</label>
                    <div className="sr-choice-row">
                      {['Online', 'On-site', 'Both'].map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => updateField('work_mode', mode)}
                          className={`sr-choice-pill ${form.work_mode === mode ? 'is-selected' : ''}`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rp-form-field">
                    <label htmlFor="sr_city">Location / City *</label>
                    <input
                      id="sr_city"
                      value={form.city}
                      onChange={(e) => updateField('city', e.target.value)}
                      placeholder="Mumbai, Maharashtra"
                    />
                  </div>

                  <div className="rp-form-field">
                    <label htmlFor="sr_industry">Industry / Business Type</label>
                    <select
                      id="sr_industry"
                      value={form.industry}
                      onChange={(e) => updateField('industry', e.target.value)}
                    >
                      <option value="Manufacturing">Manufacturing</option>
                      <option value="IT / Software">IT / Software</option>
                      <option value="Retail / E-commerce">Retail / E-commerce</option>
                      <option value="Financial Services">Financial Services</option>
                      <option value="Healthcare">Healthcare</option>
                      <option value="Real Estate">Real Estate</option>
                    </select>
                  </div>

                  <div className="rp-form-field">
                    <label>Urgency *</label>
                    <div className="sr-choice-row">
                      {[
                        ['normal', 'Normal'],
                        ['urgent', 'Urgent'],
                        ['critical', 'Immediate'],
                      ].map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => updateField('urgency', val)}
                          className={`sr-choice-pill ${form.urgency === val ? 'is-selected' : ''}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rp-form-field full-span">
                    <label htmlFor="sr_add_info">Additional Information (Optional)</label>
                    <textarea
                      id="sr_add_info"
                      rows="3"
                      maxLength={500}
                      value={form.additional_info}
                      onChange={(e) => updateField('additional_info', e.target.value)}
                      placeholder="Any specific preference, reference or other information for the professional."
                    />
                  </div>
                </div>

                <div className="sr-footer">
                  <button type="button" className="rp-btn-outline" onClick={() => setStep(3)}>
                    ← Back
                  </button>
                  <button type="button" className="rp-btn-navy" onClick={() => setStep(5)}>
                    Save &amp; Continue →
                  </button>
                </div>
              </>
            )}

            {step === 5 && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h2>5. Final Proposal</h2>
                    <p className="sr-sub">Review your details and post the requirement.</p>
                  </div>
                  <button type="button" className="rp-btn-outline" onClick={() => setStep(1)}>
                    Edit
                  </button>
                </div>

                <table className="sr-review-table">
                  <tbody>
                    <tr>
                      <th>Requirement</th>
                      <td>{form.scope_of_work || form.description}</td>
                    </tr>
                    <tr>
                      <th>Suggested Skills</th>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {form.suggested_skills.map((s) => (
                            <span key={s} className="rp-badge badge-gold">
                              {s}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <th>Project Type</th>
                      <td>{form.project_type}</td>
                    </tr>
                    <tr>
                      <th>Estimated Budget</th>
                      <td>{form.budget_preset}</td>
                    </tr>
                    <tr>
                      <th>Timeline</th>
                      <td>
                        Start: {form.expected_start_date || 'Flexible'} | Complete by:{' '}
                        {form.expected_completion_date || 'Flexible'}
                      </td>
                    </tr>
                    <tr>
                      <th>Mode of Work</th>
                      <td>{form.work_mode}</td>
                    </tr>
                    <tr>
                      <th>Industry / Business Type</th>
                      <td>{form.industry}</td>
                    </tr>
                    <tr>
                      <th>Location</th>
                      <td>{form.city || 'Pan-India'}</td>
                    </tr>
                    <tr>
                      <th>Urgency</th>
                      <td>
                        <span className="rp-badge badge-amber">
                          {form.urgency === 'critical' ? 'Immediate' : form.urgency}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <th>Additional Information</th>
                      <td>{form.additional_info || '—'}</td>
                    </tr>
                  </tbody>
                </table>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                  />
                  I confirm that the above information is correct and I agree to the Terms &amp; Conditions.
                </label>

                <div className="sr-footer">
                  <button type="button" className="rp-btn-outline" onClick={() => setStep(4)}>
                    ← Back
                  </button>
                  <button
                    type="button"
                    className="rp-btn-gold"
                    onClick={handleSubmit}
                    disabled={submitting}
                  >
                    {submitting ? 'Posting...' : 'Post Requirement'}
                  </button>
                </div>
              </>
            )}
          </section>

          {/* Right Summary Card (Step 1) */}
          {step === 1 && (
            <aside>
              <div className="sr-side-card">
                <strong style={{ display: 'block', fontSize: '0.94rem', marginBottom: '8px' }}>
                  Your Requirement Summary
                </strong>
                <p style={{ fontSize: '0.8rem', color: '#64748b', lineHeight: 1.5 }}>
                  Fill in the details step by step. A final proposal will be created based on your inputs.
                </p>
                <ul style={{ paddingLeft: '16px', margin: '10px 0', fontSize: '0.78rem', color: '#334155', lineHeight: 1.7 }}>
                  <li>AI powered matching</li>
                  <li>Right skills, right professionals</li>
                  <li>Secure &amp; confidential</li>
                  <li>Save time &amp; effort</li>
                </ul>
              </div>
              <div className="sp-ai-callout" style={{ marginTop: 0 }}>
                <strong>Your details are safe with us</strong>
                Only shared with relevant verified professionals.
              </div>
            </aside>
          )}
        </div>
      )}
    </BusinessLayout>
  );
}
