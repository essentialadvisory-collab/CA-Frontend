import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ApiClientError,
  getSignedDocumentUrl,
  profilesApi,
  uploadDocument,
} from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import GstPromptDialog from '../portal/GstPromptDialog';
import { useGstPrompt } from '../portal/gstPrompt';
import ProfessionalLayout from './ProfessionalLayout';
import './ServiceProviderInquiry.css';

const STEPS = [
  { id: 1, title: 'Basic Details', desc: 'Tell us about yourself' },
  { id: 2, title: 'Services & Skills', desc: 'Select your services' },
  { id: 3, title: 'Experience', desc: 'Your work experience' },
  { id: 4, title: 'Availability & Location', desc: 'Set your availability and location' },
  { id: 5, title: 'Certificates / Degrees', desc: 'Your certificates & degrees' },
  { id: 6, title: 'Review & Submit', desc: 'Confirm & submit form' },
];

const EXAMPLE_PROMPTS = [
  'I help businesses with GST filing and compliance',
  'I provide income tax consultancy for individuals and firms',
  'I handle ROC filings and company registrations',
];

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const AVAILABILITY_TYPES = ['Full Time', 'Part Time', 'Project Based', 'Not Available'];
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

export default function ServiceProviderInquiryPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const gst = useGstPrompt();
  // After a final submit, go to the dashboard once the GST pop-up is dismissed.
  const redirectAfterGst = useRef(false);
  const closeGst = (choice) => {
    gst.close();
    if (redirectAfterGst.current && !choice) navigate('/professional/dashboard', { replace: true });
  };

  const [step, setStep] = useState(1);
  const [maxUnlockedStep, setMaxUnlockedStep] = useState(1);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [listening, setListening] = useState(false);
  const [aiProvider, setAiProvider] = useState('');
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [serviceTab, setServiceTab] = useState('ai');
  const [customSkill, setCustomSkill] = useState('');

  const [newExp, setNewExp] = useState({
    organisation: '',
    designation: '',
    from_year: '',
    to_year: '',
    work_type: 'Full Time',
  });
  const [showExpForm, setShowExpForm] = useState(false);

  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    category_id: '',
    qualification: '',
    firm_name: '',
    experience_years: 0,
    pan_number: '',
    gst_number: '',
    city: '',
    services_description: '',
    services_skills: [],
    suggested_skills: ['GST Compliance', 'Income Tax Filing', 'ROC Compliance', 'Audit & Assurance'],
    experience_overview: '',
    work_experience: [],
    certifications: '',
    state: '',
    country: 'India',
    pin_code: '',
    remote_willing: false,
    availability_type: 'Full Time',
    available_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    preferred_hours: '10:00 AM - 6:00 PM',
    timezone: 'IST (UTC+5:30)',
    willing_to_travel: 'Within City',
    preferred_work_mode: 'In Office & Online',
    kyc_documents: [],
    kyc_status: 'pending',
    kyc_remarks: '',
  });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [catRes, profRes] = await Promise.all([
          profilesApi.getCategories(),
          profilesApi.getMyProfessionalProfile(),
        ]);
        if (!active) return;
        setCategories(catRes.categories || []);
        const p = profRes.profile;
        if (p) {
          const hydrated = {
            full_name: p.full_name || user?.full_name || '',
            email: p.email || user?.email || '',
            phone: p.phone || user?.phone || '',
            category_id: p.category_id ? String(p.category_id) : '',
            qualification: p.qualification || '',
            firm_name: p.firm_name || '',
            experience_years: p.experience_years ?? 0,
            pan_number: p.pan_number || '',
            gst_number: p.gst_number || '',
            city: p.city || '',
            services_description: p.services_description || '',
            services_skills: Array.isArray(p.services_skills) ? p.services_skills : [],
            suggested_skills:
              Array.isArray(p.suggested_skills) && p.suggested_skills.length > 0
                ? p.suggested_skills
                : ['GST Compliance', 'Income Tax Filing', 'ROC Compliance', 'Audit & Assurance'],
            experience_overview: p.experience_overview || p.bio || '',
            work_experience: Array.isArray(p.work_experience) ? p.work_experience : [],
            certifications: p.certifications || '',
            state: p.state || '',
            country: p.country || 'India',
            pin_code: p.pin_code || '',
            remote_willing: Boolean(p.remote_willing),
            availability_type: p.availability_type || 'Full Time',
            available_days:
              Array.isArray(p.available_days) && p.available_days.length > 0
                ? p.available_days
                : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
            preferred_hours: p.preferred_hours || '10:00 AM - 6:00 PM',
            timezone: p.timezone || 'IST (UTC+5:30)',
            willing_to_travel: p.willing_to_travel || 'Within City',
            preferred_work_mode: p.preferred_work_mode || 'In Office & Online',
            kyc_documents: Array.isArray(p.kyc_documents) ? p.kyc_documents : [],
            kyc_status: p.kyc_status || 'pending',
            kyc_remarks: p.kyc_remarks || '',
          };
          setForm(hydrated);

          let firstIncomplete = 1;
          if (!getStepError(1, hydrated)) firstIncomplete = 2;
          if (firstIncomplete === 2 && !getStepError(2, hydrated)) firstIncomplete = 3;
          if (firstIncomplete === 3 && !getStepError(3, hydrated)) firstIncomplete = 4;
          if (firstIncomplete === 4 && !getStepError(4, hydrated)) firstIncomplete = 5;
          if (firstIncomplete === 5 && !getStepError(5, hydrated)) firstIncomplete = 6;
          setStep(firstIncomplete);
          setMaxUnlockedStep(firstIncomplete);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof ApiClientError ? err.message : 'Failed to load profile.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrorMsg('');
    setSuccessMsg('');
  };

  const buildPayload = (submitInquiry = false) => ({
    ...(form.full_name.trim() ? { full_name: form.full_name.trim() } : {}),
    ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
    ...(form.category_id ? { category_id: Number(form.category_id) } : {}),
    ...(form.qualification.trim() ? { qualification: form.qualification.trim() } : {}),
    experience_years: Number(form.experience_years) || 0,
    ...(form.city.trim() ? { city: form.city.trim() } : {}),
    ...(form.firm_name.trim() ? { firm_name: form.firm_name.trim() } : {}),
    ...(form.pan_number.trim() ? { pan_number: form.pan_number.trim().toUpperCase() } : {}),
    ...(form.gst_number.trim() ? { gst_number: form.gst_number.trim().toUpperCase() } : {}),
    services_description: form.services_description.trim(),
    services_skills: form.services_skills,
    suggested_skills: form.suggested_skills,
    experience_overview: form.experience_overview.trim(),
    bio: form.experience_overview.trim(),
    work_experience: form.work_experience,
    certifications: form.certifications.trim(),
    state: form.state.trim(),
    country: form.country.trim() || 'India',
    pin_code: form.pin_code.trim(),
    remote_willing: Boolean(form.remote_willing),
    availability_type: form.availability_type,
    available_days: form.available_days,
    preferred_hours: form.preferred_hours,
    timezone: form.timezone,
    willing_to_travel: form.willing_to_travel,
    preferred_work_mode: form.preferred_work_mode,
    kyc_documents: form.kyc_documents,
    ...(submitInquiry ? { submit_inquiry: true } : {}),
  });

  const getStepError = (targetStep, data = form) => {
    if (targetStep === 1) {
      if (!data.full_name?.trim() || data.full_name.trim().length < 2) {
        return 'Full Name is required (at least 2 characters).';
      }
      if (!data.category_id) {
        return 'Please select your Professional Category.';
      }
      if (!data.phone?.trim() || data.phone.trim().length < 8) {
        return 'Please enter a valid Mobile Number.';
      }
      if (!data.pan_number?.trim() || !/^[A-Za-z]{5}[0-9]{4}[A-Za-z]$/.test(data.pan_number.trim())) {
        return 'Please enter a valid 10-character PAN Number (e.g. ABCDE1234F).';
      }
      if (
        data.gst_number?.trim() &&
        !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(data.gst_number.trim().toUpperCase())
      ) {
        return 'Please enter a valid 15-character GSTIN (e.g. 27ABCDE1234F1Z5), or leave it empty.';
      }
      if (!data.city?.trim() || data.city.trim().length < 2) {
        return 'Please enter your Location / City.';
      }
    }
    if (targetStep === 2) {
      if (!Array.isArray(data.services_skills) || data.services_skills.length === 0) {
        return 'Please select or add at least one Service / Skill before continuing.';
      }
    }
    if (targetStep === 3) {
      if (!data.qualification?.trim() || data.qualification.trim().length < 2) {
        return 'Primary Qualification is required.';
      }
      if (
        !data.experience_overview?.trim() &&
        (!Array.isArray(data.work_experience) || data.work_experience.length === 0)
      ) {
        return 'Please provide an Experience Overview or add at least one Work Experience entry.';
      }
    }
    if (targetStep === 4) {
      if (!data.city?.trim() || !data.state?.trim() || !data.country?.trim()) {
        return 'Primary Location, State, and Country are required.';
      }
      if (
        data.availability_type !== 'Not Available' &&
        (!Array.isArray(data.available_days) || data.available_days.length === 0)
      ) {
        return 'Please select at least one Available Day.';
      }
    }
    if (targetStep === 5) {
      if (!Array.isArray(data.kyc_documents) || data.kyc_documents.length === 0) {
        return 'Please upload at least one Certificate, Degree, or KYC Document before proceeding to Review.';
      }
    }
    return '';
  };

  const goToStep = (targetStep) => {
    if (targetStep <= maxUnlockedStep) {
      setErrorMsg('');
      setStep(targetStep);
    } else {
      setErrorMsg('Please complete the current step first before moving ahead.');
    }
  };

  const saveProgress = async ({ nextStep = null, submitInquiry = false } = {}) => {
    if (nextStep && nextStep > step) {
      const validationErr = getStepError(step);
      if (validationErr) {
        setErrorMsg(validationErr);
        return;
      }
    }

    if (submitInquiry) {
      for (const s of [1, 2, 3, 4, 5]) {
        const err = getStepError(s);
        if (err) {
          setErrorMsg(`Step ${s}: ${err}`);
          setStep(s);
          return;
        }
      }
    }

    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await profilesApi.updateMyProfessionalProfile(buildPayload(submitInquiry));
      const fresh = (await refreshUser()) || user;
      // Step 1 holds the GST field; ask about GST after it is saved, or on final submit.
      const gstAsked = (submitInquiry || step === 1) && gst.ask(fresh);
      if (submitInquiry) {
        if (gstAsked) {
          redirectAfterGst.current = true;
          setSuccessMsg('Service Provider Inquiry submitted!');
        } else {
          setSuccessMsg('Service Provider Inquiry submitted! Redirecting to your dashboard...');
          setTimeout(() => navigate('/professional/dashboard', { replace: true }), 900);
        }
      } else if (nextStep) {
        setMaxUnlockedStep((prev) => Math.max(prev, nextStep));
        setStep(nextStep);
      } else {
        setSuccessMsg('Draft saved.');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Unable to save progress. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSuggestSkills = async () => {
    if (!form.services_description.trim()) {
      setErrorMsg('Please describe your services first so we can suggest skills.');
      return;
    }
    setSuggesting(true);
    setErrorMsg('');
    try {
      const res = await profilesApi.suggestSkills(form.services_description);
      const suggested = res.suggestedSkills || [];
      setAiProvider(res.provider || '');
      setForm((prev) => ({
        ...prev,
        suggested_skills: suggested,
        services_skills: Array.from(new Set([...prev.services_skills, ...suggested.slice(0, 3)])),
      }));
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Failed to suggest skills.');
    } finally {
      setSuggesting(false);
    }
  };

  const handleVoiceDescribe = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg('Voice input is not supported in this browser. Please type your description.');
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
          'services_description',
          form.services_description ? `${form.services_description} ${transcript}` : transcript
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
      const exists = prev.services_skills.includes(skill);
      return {
        ...prev,
        services_skills: exists
          ? prev.services_skills.filter((s) => s !== skill)
          : [...prev.services_skills, skill],
      };
    });
  };

  const addCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (!trimmed) return;
    if (!form.services_skills.includes(trimmed)) {
      updateField('services_skills', [...form.services_skills, trimmed]);
    }
    setCustomSkill('');
  };

  const toggleDay = (day) => {
    setForm((prev) => {
      const exists = prev.available_days.includes(day);
      return {
        ...prev,
        available_days: exists
          ? prev.available_days.filter((d) => d !== day)
          : [...prev.available_days, day],
      };
    });
  };

  const handleAddExperience = () => {
    if (!newExp.organisation.trim() || !newExp.designation.trim()) {
      setErrorMsg('Organisation and Designation are required.');
      return;
    }
    updateField('work_experience', [...form.work_experience, newExp]);
    setNewExp({ organisation: '', designation: '', from_year: '', to_year: '', work_type: 'Full Time' });
    setShowExpForm(false);
  };

  const handleDocUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const uploadedDocs = [];
      for (const file of files) {
        if (!ALLOWED_TYPES.includes(file.type)) {
          throw new ApiClientError('Only PDF, JPG, and PNG files are allowed.', 400);
        }
        if (file.size > MAX_FILE_SIZE) {
          throw new ApiClientError('Each file must be 5 MB or less.', 400);
        }
        const res = await uploadDocument(file, 'kyc');
        uploadedDocs.push({
          filePath: res.filePath,
          fileName: res.fileName,
          mimeType: res.mimeType,
          size: res.size,
        });
      }
      updateField('kyc_documents', [...form.kyc_documents, ...uploadedDocs]);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const selectedCategoryName =
    categories.find((c) => String(c.id) === String(form.category_id))?.name || '';

  return (
    <ProfessionalLayout>
      <div className="sp-inq-top-head">
        <div>
          <h1>
            Service Provider <span>Inquiry Form</span>
          </h1>
          <p>Complete each step in order to submit your profile for KYC verification.</p>
        </div>
        <span
          className={`rp-badge ${
            form.kyc_status === 'approved'
              ? 'badge-green'
              : form.kyc_status === 'rejected'
              ? 'badge-red'
              : 'badge-amber'
          }`}
        >
          KYC: {form.kyc_status === 'approved' ? 'Verified' : form.kyc_status === 'rejected' ? 'Rejected' : 'Pending Verification'}
        </span>
      </div>

      {form.kyc_status === 'rejected' && form.kyc_remarks && (
        <div className="rp-alert rp-alert-error" role="alert">
          <span>
            <strong>KYC Rejected:</strong> {form.kyc_remarks}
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
        <div className="sp-inq-layout">
          {/* Left Razorpay-Style Stepper */}
          <aside className="sp-inq-sidebar">
            <div className="sp-inq-side-card">
              <div className="sp-rzp-stepper">
                {STEPS.map((s) => {
                  const isDone = s.id < maxUnlockedStep && step !== s.id;
                  const isActive = step === s.id;
                  const isLocked = s.id > maxUnlockedStep;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => goToStep(s.id)}
                      disabled={isLocked}
                      className={`sp-rzp-step ${isActive ? 'is-active' : ''} ${
                        isDone ? 'is-done' : ''
                      } ${isLocked ? 'is-locked' : ''}`}
                    >
                      <span className="sp-rzp-circle">{isDone ? '✓' : s.id}</span>
                      <span className="sp-rzp-text">
                        <strong>{s.title}</strong>
                        <small>{s.desc}</small>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sp-inq-side-card" style={{ textAlign: 'center' }}>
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

          {/* Center Form Card */}
          <section className="sp-inq-main-card">
            {step === 1 && (
              <>
                <h2>1. Basic Details</h2>
                <p className="sp-inq-sub">Tell us about yourself and your primary practice.</p>
                <div className="rp-form-grid">
                  <div className="rp-form-field">
                    <label htmlFor="full_name">Full Name *</label>
                    <input
                      id="full_name"
                      value={form.full_name}
                      onChange={(e) => updateField('full_name', e.target.value)}
                      placeholder="Enter your full name"
                    />
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="category_id">Professional Category *</label>
                    <select
                      id="category_id"
                      value={form.category_id}
                      onChange={(e) => updateField('category_id', e.target.value)}
                    >
                      <option value="">Select your primary category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="email">Email Address *</label>
                    <input id="email" value={form.email} disabled />
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="phone">Mobile Number *</label>
                    <input
                      id="phone"
                      value={form.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                      placeholder="+91 9876543210"
                    />
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="firm_name">Firm / Practice Name (Optional)</label>
                    <input
                      id="firm_name"
                      value={form.firm_name}
                      onChange={(e) => updateField('firm_name', e.target.value)}
                      placeholder="Enter firm or practice name"
                    />
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="experience_years">Years of Experience *</label>
                    <input
                      id="experience_years"
                      type="number"
                      min="0"
                      max="60"
                      value={form.experience_years}
                      onChange={(e) => updateField('experience_years', e.target.value)}
                    />
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="pan_number">PAN Number *</label>
                    <input
                      id="pan_number"
                      value={form.pan_number}
                      onChange={(e) => updateField('pan_number', e.target.value)}
                      placeholder="ABCDE1234F"
                    />
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="gst_number">GST Number (If Applicable)</label>
                    <input
                      id="gst_number"
                      value={form.gst_number}
                      onChange={(e) => updateField('gst_number', e.target.value)}
                      placeholder="27ABCDE1234F1Z5"
                    />
                  </div>
                  <div className="rp-form-field full-span">
                    <label htmlFor="city">Location *</label>
                    <input
                      id="city"
                      value={form.city}
                      onChange={(e) => updateField('city', e.target.value)}
                      placeholder="Enter your city / location"
                    />
                  </div>
                </div>
                <div className="sp-ai-callout">
                  <strong>We use AI to understand your requirement</strong>
                  Our AI will analyse your input and suggest the most relevant skills and services.
                </div>
                <div className="sp-inq-footer">
                  <button
                    type="button"
                    className="rp-btn-outline"
                    onClick={() => saveProgress({ submitInquiry: false })}
                    disabled={saving}
                  >
                    Save Draft
                  </button>
                  <button
                    type="button"
                    className="rp-btn-navy"
                    onClick={() => saveProgress({ nextStep: 2 })}
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save & Continue →'}
                  </button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h2>2. Services &amp; Skills</h2>
                <p className="sp-inq-sub">
                  Tell us the services you provide and your key skills. You can add them manually or use AI assistance.
                </p>

                <div className="rp-tabs">
                  {[
                    ['ai', 'AI Assistant (Recommended)'],
                    ['write', 'Write Manually'],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      className={`rp-tab-btn ${serviceTab === key ? 'is-active' : ''}`}
                      onClick={() => setServiceTab(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="rp-form-field">
                  <label htmlFor="services_desc">Describe your services or expertise in your own words</label>
                  <textarea
                    id="services_desc"
                    rows="4"
                    value={form.services_description}
                    onChange={(e) => updateField('services_description', e.target.value)}
                    placeholder="e.g. I help businesses with GST filing, notice representation, and annual ROC compliance..."
                  />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', margin: '12px 0' }}>
                  {EXAMPLE_PROMPTS.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      className="sp-example-chip"
                      onClick={() => updateField('services_description', ex)}
                    >
                      {ex}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', margin: '14px 0' }}>
                  <button
                    type="button"
                    className="rp-btn-gold"
                    onClick={handleSuggestSkills}
                    disabled={suggesting}
                  >
                    {suggesting ? 'Analyzing with AI...' : 'Suggest Skills with AI'}
                  </button>
                  <button
                    type="button"
                    className="rp-btn-outline"
                    onClick={handleVoiceDescribe}
                    disabled={listening}
                  >
                    {listening ? 'Listening...' : 'Speak Services (Mic)'}
                  </button>
                  {aiProvider === 'nvidia' && (
                    <span className="rp-badge badge-gold">AI Powered</span>
                  )}
                </div>

                <div style={{ marginTop: '14px' }}>
                  <strong style={{ fontSize: '0.85rem', display: 'block', marginBottom: '8px' }}>
                    Selected &amp; Suggested Skills (click to toggle):
                  </strong>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {Array.from(new Set([...form.suggested_skills, ...form.services_skills])).map(
                      (skill) => {
                        const selected = form.services_skills.includes(skill);
                        return (
                          <button
                            key={skill}
                            type="button"
                            onClick={() => toggleSkill(skill)}
                            className={`sp-skill-chip ${selected ? 'is-selected' : ''}`}
                          >
                            {selected ? '✓ ' : '+ '}
                            {skill}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', marginTop: '14px' }}>
                  <input
                    type="text"
                    value={customSkill}
                    onChange={(e) => setCustomSkill(e.target.value)}
                    placeholder="Add a custom skill..."
                    style={{
                      flex: 1,
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                    }}
                  />
                  <button type="button" className="rp-btn-outline" onClick={addCustomSkill}>
                    + Add Skill
                  </button>
                </div>

                <div className="sp-inq-footer">
                  <button type="button" className="rp-btn-outline" onClick={() => setStep(1)}>
                    ← Back
                  </button>
                  <button
                    type="button"
                    className="rp-btn-navy"
                    onClick={() => saveProgress({ nextStep: 3 })}
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save & Continue →'}
                  </button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h2>3. Experience</h2>
                <p className="sp-inq-sub">Tell us about your work experience and expertise.</p>

                <div className="rp-form-grid">
                  <div className="rp-form-field">
                    <label htmlFor="qualification">Primary Qualification</label>
                    <input
                      id="qualification"
                      value={form.qualification}
                      onChange={(e) => updateField('qualification', e.target.value)}
                      placeholder="e.g. Chartered Accountant (FCA)"
                    />
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="total_exp">Total Experience (Years) *</label>
                    <input
                      id="total_exp"
                      type="number"
                      min="0"
                      max="60"
                      value={form.experience_years}
                      onChange={(e) => updateField('experience_years', e.target.value)}
                    />
                  </div>
                  <div className="rp-form-field full-span">
                    <label htmlFor="exp_overview">Experience Overview</label>
                    <textarea
                      id="exp_overview"
                      rows="3"
                      value={form.experience_overview}
                      onChange={(e) => updateField('experience_overview', e.target.value)}
                      placeholder="Briefly describe your overall work experience, areas of expertise, and key achievements..."
                    />
                  </div>
                </div>

                <div
                  style={{
                    marginTop: '18px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <strong style={{ fontSize: '0.9rem' }}>Work Experience Details</strong>
                  <button
                    type="button"
                    className="rp-btn-outline"
                    onClick={() => setShowExpForm((p) => !p)}
                  >
                    + Add Experience
                  </button>
                </div>

                {showExpForm && (
                  <div
                    className="rp-form-grid"
                    style={{
                      marginTop: '12px',
                      padding: '14px',
                      background: '#f8fafc',
                      borderRadius: '10px',
                    }}
                  >
                    <div className="rp-form-field">
                      <label>Organisation / Firm *</label>
                      <input
                        value={newExp.organisation}
                        onChange={(e) => setNewExp((p) => ({ ...p, organisation: e.target.value }))}
                      />
                    </div>
                    <div className="rp-form-field">
                      <label>Designation *</label>
                      <input
                        value={newExp.designation}
                        onChange={(e) => setNewExp((p) => ({ ...p, designation: e.target.value }))}
                      />
                    </div>
                    <div className="rp-form-field">
                      <label>From Year</label>
                      <input
                        value={newExp.from_year}
                        onChange={(e) => setNewExp((p) => ({ ...p, from_year: e.target.value }))}
                        placeholder="2018"
                      />
                    </div>
                    <div className="rp-form-field">
                      <label>To Year</label>
                      <input
                        value={newExp.to_year}
                        onChange={(e) => setNewExp((p) => ({ ...p, to_year: e.target.value }))}
                        placeholder="Present"
                      />
                    </div>
                    <div className="rp-form-field full-span">
                      <button type="button" className="rp-btn-gold" onClick={handleAddExperience}>
                        Add Entry
                      </button>
                    </div>
                  </div>
                )}

                {form.work_experience.length === 0 ? (
                  <div className="sp-exp-empty">
                    No experience added yet. Click <strong>+ Add Experience</strong> to get started.
                  </div>
                ) : (
                  <div className="rp-table-wrap" style={{ marginTop: '12px' }}>
                    <table className="rp-table">
                      <thead>
                        <tr>
                          <th>Organisation / Firm</th>
                          <th>Designation</th>
                          <th>From</th>
                          <th>To</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {form.work_experience.map((exp, idx) => (
                          <tr key={idx}>
                            <td>{exp.organisation}</td>
                            <td>{exp.designation}</td>
                            <td>{exp.from_year || '—'}</td>
                            <td>{exp.to_year || '—'}</td>
                            <td>
                              <button
                                type="button"
                                className="rp-btn-outline"
                                onClick={() =>
                                  updateField(
                                    'work_experience',
                                    form.work_experience.filter((_, i) => i !== idx)
                                  )
                                }
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="rp-form-field" style={{ marginTop: '18px' }}>
                  <label htmlFor="certifications">Certifications &amp; Achievements (Optional)</label>
                  <input
                    id="certifications"
                    value={form.certifications}
                    onChange={(e) => updateField('certifications', e.target.value)}
                    placeholder="e.g. CA, DISA, Registered GST Practitioner"
                  />
                </div>

                <div className="sp-inq-footer">
                  <button type="button" className="rp-btn-outline" onClick={() => setStep(2)}>
                    ← Back
                  </button>
                  <button
                    type="button"
                    className="rp-btn-navy"
                    onClick={() => saveProgress({ nextStep: 4 })}
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save & Continue →'}
                  </button>
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <h2>4. Availability &amp; Location</h2>
                <p className="sp-inq-sub">Tell us where you are located and when you are available.</p>

                <div className="rp-form-grid">
                  <div className="rp-form-field full-span">
                    <label htmlFor="primary_loc">Primary Location *</label>
                    <input
                      id="primary_loc"
                      value={form.city}
                      onChange={(e) => updateField('city', e.target.value)}
                      placeholder="Mumbai, Maharashtra"
                    />
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="state">State</label>
                    <input
                      id="state"
                      value={form.state}
                      onChange={(e) => updateField('state', e.target.value)}
                      placeholder="Maharashtra"
                    />
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="country">Country</label>
                    <input
                      id="country"
                      value={form.country}
                      onChange={(e) => updateField('country', e.target.value)}
                    />
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="pin_code">PIN Code</label>
                    <input
                      id="pin_code"
                      value={form.pin_code}
                      onChange={(e) => updateField('pin_code', e.target.value)}
                      placeholder="400001"
                    />
                  </div>
                  <div className="rp-form-field" style={{ justifyContent: 'center' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        style={{ width: 'auto' }}
                        checked={form.remote_willing}
                        onChange={(e) => updateField('remote_willing', e.target.checked)}
                      />
                      Available for clients from other cities / countries
                    </label>
                  </div>

                  <div className="rp-form-field">
                    <label htmlFor="availability_type">Availability Type *</label>
                    <select
                      id="availability_type"
                      value={form.availability_type}
                      onChange={(e) => updateField('availability_type', e.target.value)}
                    >
                      {AVAILABILITY_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rp-form-field">
                    <label htmlFor="preferred_hours">Preferred Working Hours</label>
                    <input
                      id="preferred_hours"
                      value={form.preferred_hours}
                      onChange={(e) => updateField('preferred_hours', e.target.value)}
                    />
                  </div>

                  <div className="rp-form-field full-span">
                    <label>Available Days</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {DAYS.map((day) => {
                        const active = form.available_days.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => toggleDay(day)}
                            className={`sp-skill-chip ${active ? 'is-selected' : ''}`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rp-form-field">
                    <label htmlFor="willing_to_travel">Willing to Travel</label>
                    <select
                      id="willing_to_travel"
                      value={form.willing_to_travel}
                      onChange={(e) => updateField('willing_to_travel', e.target.value)}
                    >
                      <option value="No Travel (Remote Only)">No Travel (Remote Only)</option>
                      <option value="Within City">Within City</option>
                      <option value="Within India">Within India</option>
                    </select>
                  </div>

                  <div className="rp-form-field">
                    <label htmlFor="preferred_work_mode">Preferred Work Mode</label>
                    <select
                      id="preferred_work_mode"
                      value={form.preferred_work_mode}
                      onChange={(e) => updateField('preferred_work_mode', e.target.value)}
                    >
                      <option value="Online">Online</option>
                      <option value="In Office">In Office</option>
                      <option value="In Office & Online">In Office &amp; Online</option>
                    </select>
                  </div>
                </div>

                <div className="sp-inq-footer">
                  <button type="button" className="rp-btn-outline" onClick={() => setStep(3)}>
                    ← Back
                  </button>
                  <button
                    type="button"
                    className="rp-btn-navy"
                    onClick={() => saveProgress({ nextStep: 5 })}
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save & Continue →'}
                  </button>
                </div>
              </>
            )}

            {step === 5 && (
              <>
                <h2>5. Your Certificates / Degrees</h2>
                <p className="sp-inq-sub">
                  Upload educational qualifications, professional certificates, licenses, or KYC documents.
                </p>

                <div className="sp-dropzone">
                  <p style={{ margin: '0 0 10px', fontWeight: 600 }}>
                    Upload Certificates / Degrees (PDF, JPG, PNG — max 5 MB per file)
                  </p>
                  <input
                    id="kyc_files_input"
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    onChange={handleDocUpload}
                    disabled={uploading}
                  />
                  {uploading && (
                    <p style={{ margin: '10px 0 0', color: '#c89b3c', fontWeight: 600 }}>
                      Uploading to secure storage...
                    </p>
                  )}
                </div>

                <div style={{ marginTop: '18px' }}>
                  <strong style={{ fontSize: '0.9rem' }}>
                    Uploaded Documents ({form.kyc_documents.length})
                  </strong>
                  {form.kyc_documents.length === 0 ? (
                    <p style={{ fontSize: '0.84rem', color: '#64748b' }}>
                      No documents uploaded yet.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                      {form.kyc_documents.map((doc, idx) => (
                        <div
                          key={doc.filePath}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '10px 12px',
                            border: '1px solid #e2e8f0',
                            borderRadius: '10px',
                          }}
                        >
                          <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>{doc.fileName}</span>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="button"
                              className="rp-btn-outline"
                              onClick={() => getSignedDocumentUrl(doc.filePath)}
                            >
                              View
                            </button>
                            <button
                              type="button"
                              className="rp-btn-outline"
                              onClick={() =>
                                updateField(
                                  'kyc_documents',
                                  form.kyc_documents.filter((_, i) => i !== idx)
                                )
                              }
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="sp-inq-footer">
                  <button type="button" className="rp-btn-outline" onClick={() => setStep(4)}>
                    ← Back
                  </button>
                  <button
                    type="button"
                    className="rp-btn-navy"
                    onClick={() => saveProgress({ nextStep: 6 })}
                    disabled={saving || uploading}
                  >
                    {saving ? 'Saving...' : 'Save & Continue →'}
                  </button>
                </div>
              </>
            )}

            {step === 6 && (
              <>
                <h2>6. Review &amp; Submit</h2>
                <p className="sp-inq-sub">
                  Please review your information before submitting. You can edit any section if needed.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div className="sp-inq-side-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <strong>Basic Details</strong>
                      <button type="button" className="rp-btn-outline" onClick={() => setStep(1)}>
                        Edit
                      </button>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: '#334155' }}>
                      {form.full_name} • {selectedCategoryName || 'No category'} • PAN:{' '}
                      {form.pan_number || '—'} • {form.city || '—'}
                    </p>
                  </div>

                  <div className="sp-inq-side-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <strong>Services &amp; Skills</strong>
                      <button type="button" className="rp-btn-outline" onClick={() => setStep(2)}>
                        Edit
                      </button>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: '#334155' }}>
                      {form.services_skills.length > 0
                        ? form.services_skills.join(', ')
                        : 'No skills selected'}
                    </p>
                  </div>

                  <div className="sp-inq-side-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <strong>Experience &amp; Availability</strong>
                      <button type="button" className="rp-btn-outline" onClick={() => setStep(3)}>
                        Edit
                      </button>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: '#334155' }}>
                      {form.experience_years} yrs • {form.availability_type} •{' '}
                      {form.preferred_work_mode} • {form.kyc_documents.length} document(s) attached
                    </p>
                  </div>
                </div>

                <div className="sp-inq-footer">
                  <button type="button" className="rp-btn-outline" onClick={() => setStep(5)}>
                    ← Back
                  </button>
                  <button
                    type="button"
                    className="rp-btn-gold"
                    onClick={() => saveProgress({ submitInquiry: true })}
                    disabled={saving}
                  >
                    {saving ? 'Submitting...' : 'Submit Inquiry'}
                  </button>
                </div>
              </>
            )}
          </section>

          {/* Right Inquiry Summary */}
          <aside className="sp-inq-summary">
            <div className="sp-inq-side-card">
              <strong style={{ display: 'block', fontSize: '0.94rem', marginBottom: '10px' }}>
                Your Inquiry Summary
              </strong>
              <div className="sp-summary-row">
                <span>Professional Category</span>
                <span className={`sp-summary-status ${form.category_id ? 'status-added' : 'status-missing'}`}>
                  {form.category_id ? 'Completed' : 'Not added'}
                </span>
              </div>
              <div className="sp-summary-row">
                <span>Services Selected</span>
                <span
                  className={`sp-summary-status ${
                    form.services_skills.length > 0 ? 'status-added' : 'status-missing'
                  }`}
                >
                  {form.services_skills.length > 0 ? 'Completed' : 'Not added'}
                </span>
              </div>
              <div className="sp-summary-row">
                <span>Experience</span>
                <span
                  className={`sp-summary-status ${
                    Number(form.experience_years) > 0 || form.experience_overview
                      ? 'status-added'
                      : 'status-missing'
                  }`}
                >
                  {Number(form.experience_years) > 0 || form.experience_overview
                    ? 'Completed'
                    : 'Not added'}
                </span>
              </div>
              <div className="sp-summary-row">
                <span>Location</span>
                <span className={`sp-summary-status ${form.city ? 'status-added' : 'status-missing'}`}>
                  {form.city ? 'Completed' : 'Not added'}
                </span>
              </div>
              <div className="sp-summary-row">
                <span>Availability</span>
                <span className="sp-summary-status status-added">{form.availability_type}</span>
              </div>
              <div className="sp-summary-row">
                <span>Documents</span>
                <span
                  className={`sp-summary-status ${
                    form.kyc_documents.length > 0 ? 'status-added' : 'status-missing'
                  }`}
                >
                  {form.kyc_documents.length > 0
                    ? `${form.kyc_documents.length} Uploaded`
                    : 'Not added'}
                </span>
              </div>
            </div>

            <div className="sp-ai-callout" style={{ marginTop: 0 }}>
              <strong>Your information is secure</strong>
              We never share your details with anyone without your permission.
            </div>
          </aside>
        </div>
      )}
      <GstPromptDialog open={gst.open} onClose={closeGst} />
    </ProfessionalLayout>
  );
}
