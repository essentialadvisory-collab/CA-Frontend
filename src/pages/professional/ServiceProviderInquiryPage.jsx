import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  aiApi,
  ApiClientError,
  authApi,
  getSignedDocumentUrl,
  profilesApi,
  uploadDocument,
  utilsApi,
} from '../../lib/api';
import { LINKEDIN_ENABLED, startLinkedInConnect } from '../../lib/linkedinConnect';
import { useAuth } from '../../context/AuthContext';
import GstPromptDialog from '../portal/GstPromptDialog';
import { useGstPrompt } from '../portal/gstPrompt';
import ProfessionalLayout from './ProfessionalLayout';
import ProfilePhotoCard from './ProfilePhotoCard';
import './ServiceProviderInquiry.css';

const STEPS = [
  { id: 1, title: 'Basic Details', desc: 'Details, location & availability' },
  { id: 2, title: 'Services & Skills', desc: 'Select your services' },
  { id: 3, title: 'Experience', desc: 'Optional · work history' },
  { id: 4, title: 'Certificates / Degrees', desc: 'Optional & private' },
  { id: 5, title: 'Review & Submit', desc: 'Check everything & submit' },
];

const GST_EXEMPT_REASONS = {
  turnover_below_limit: 'Aggregate turnover is less than threshold',
  exempt_service: 'Service is exempt',
  others: 'Others',
};

const sectionId = (n) => `sp-section-${n}`;

function scrollToSection(n) {
  document.getElementById(sectionId(n))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// One labelled value in the final review. Empty required values are flagged.
function ReviewRow({ label, value, required = false, wide = false }) {
  const empty = value === undefined || value === null || String(value).trim() === '';
  return (
    <div className={`sp-review-row ${wide ? 'is-wide' : ''}`}>
      <dt>{label}</dt>
      <dd className={empty ? (required ? 'is-missing' : 'is-empty') : ''}>
        {empty ? (required ? 'Not provided' : '—') : value}
      </dd>
    </div>
  );
}

function ReviewGroup({ title, section, error, children }) {
  return (
    <div className="sp-review-group">
      <div className="sp-review-head">
        <strong>{title}</strong>
        <button type="button" className="sp-review-edit" onClick={() => scrollToSection(section)}>
          Edit
        </button>
      </div>
      {error && <p className="sp-review-error">{error}</p>}
      <dl className="sp-review-grid">{children}</dl>
    </div>
  );
}

const EXAMPLE_PROMPTS = [
  'I help businesses with GST filing and compliance',
  'I provide income tax consultancy for individuals and firms',
  'I handle ROC filings and company registrations',
];

const INDIAN_MOBILE_RE = /^(?:\+?91[\s-]?)?[6-9]\d{9}$/;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const CURRENT_YEAR = new Date().getFullYear();
const START_YEARS = Array.from({ length: CURRENT_YEAR - 1959 }, (_, i) => CURRENT_YEAR - i);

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

  // All sections render on one page; activeSection only drives the navigator highlight.
  const [activeSection, setActiveSection] = useState(1);
  // Inline "needs attention" messages appear only after the first submit attempt.
  const [showErrors, setShowErrors] = useState(false);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const { hash } = useLocation();

  // Deep link from the KYC-rejected pop-up / email: /professional/profile#kyc opens the upload section.
  useEffect(() => {
    if (loading || hash !== '#kyc') return undefined;
    const t = setTimeout(() => scrollToSection(4), 150);
    return () => clearTimeout(t);
  }, [loading, hash]);
  const [saving, setSaving] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [listening, setListening] = useState(false);
  const [aiProvider, setAiProvider] = useState('');
  const [uploading, setUploading] = useState(false);
  const [pinLoading, setPinLoading] = useState(false);
  const [pinStatus, setPinStatus] = useState({ ok: true, text: '' });
  const [linkingLinkedin, setLinkingLinkedin] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);
  const [aiQuestions, setAiQuestions] = useState([]);
  const [aiAnswers, setAiAnswers] = useState({});
  const [askingAi, setAskingAi] = useState(false);
  const [draftingProfile, setDraftingProfile] = useState(false);
  const [draftingExp, setDraftingExp] = useState(false);
  const [draftingAch, setDraftingAch] = useState(false);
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
    experience_mode: 'years',
    experience_years: 0,
    experience_start_year: '',
    pan_number: '',
    gst_number: '',
    gst_exempt: Boolean(user?.gst_exempt),
    gst_exempt_reason: user?.gst_exempt_reason || 'turnover_below_limit',
    city: '',
    services_description: '',
    ai_generated_profile: '',
    services_skills: [],
    suggested_skills: ['GST Compliance', 'Income Tax Filing', 'ROC Compliance', 'Audit & Assurance'],
    experience_overview: '',
    achievements: '',
    work_experience: [],
    certifications: '',
    state: '',
    country: 'India',
    pin_code: '',
    address: user?.address || '',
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
            experience_mode: p.experience_start_year ? 'start_year' : 'years',
            experience_years: p.experience_years ?? 0,
            experience_start_year: p.experience_start_year ? String(p.experience_start_year) : '',
            pan_number: p.pan_number || '',
            gst_number: p.gst_number || '',
            gst_exempt: Boolean(p.gst_exempt ?? user?.gst_exempt),
            gst_exempt_reason: p.gst_exempt_reason || user?.gst_exempt_reason || 'turnover_below_limit',
            city: p.city || '',
            services_description: p.services_description || '',
            ai_generated_profile: p.ai_generated_profile || '',
            services_skills: Array.isArray(p.services_skills) ? p.services_skills : [],
            suggested_skills:
              Array.isArray(p.suggested_skills) && p.suggested_skills.length > 0
                ? p.suggested_skills
                : ['GST Compliance', 'Income Tax Filing', 'ROC Compliance', 'Audit & Assurance'],
            experience_overview: p.experience_overview || p.bio || '',
            achievements: p.achievements || '',
            work_experience: Array.isArray(p.work_experience) ? p.work_experience : [],
            certifications: p.certifications || '',
            state: p.state || '',
            country: p.country || 'India',
            pin_code: p.pin_code || '',
            address: p.address || user?.address || '',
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
    // Loads once on mount; the user fields are only fallbacks for an empty profile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Highlight the navigator entry for the section currently in view.
  // The active one is the last section whose top has passed 40% of the viewport
  // (or the last section once the page is scrolled to the bottom).
  useEffect(() => {
    if (loading) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      let current = 1;
      for (const s of STEPS) {
        const el = document.getElementById(sectionId(s.id));
        if (el && el.getBoundingClientRect().top <= line) current = s.id;
      }
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      setActiveSection(atBottom ? STEPS[STEPS.length - 1].id : current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [loading]);

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrorMsg('');
    setSuccessMsg('');
  };

  const lookupPin = async (pin) => {
    const clean = String(pin || '').replace(/\D/g, '').slice(0, 6);
    if (clean.length !== 6) {
      setPinStatus({ ok: true, text: '' });
      return;
    }
    setPinLoading(true);
    setPinStatus({ ok: true, text: 'Detecting city & state…' });
    try {
      const res = await utilsApi.lookupPincode(clean);
      setForm((prev) => ({
        ...prev,
        pin_code: clean,
        city: res.city || prev.city,
        state: res.state || prev.state,
        country: res.country || prev.country || 'India',
      }));
      setPinStatus({
        ok: true,
        text: `✓ Auto-detected: ${[res.city, res.state].filter(Boolean).join(', ')}`,
      });
    } catch (err) {
      setPinStatus({
        ok: false,
        text: err instanceof ApiClientError ? err.message : 'Could not detect location for this PIN code.',
      });
    } finally {
      setPinLoading(false);
    }
  };

  const handleSendVerifyEmail = async () => {
    setSendingVerify(true);
    setErrorMsg('');
    try {
      const res = await authApi.sendVerification();
      setSuccessMsg(res.demoVerifyUrl ? `${res.message} Link: ${res.demoVerifyUrl}` : res.message);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Could not send verification email.');
    } finally {
      setSendingVerify(false);
    }
  };

  // Connecting proves ownership with a real LinkedIn sign-in (redirects away and back);
  // disconnecting is a plain API call.
  const handleToggleLinkedin = async () => {
    setLinkingLinkedin(true);
    setErrorMsg('');
    try {
      if (!user?.linkedin_connected) {
        await startLinkedInConnect('/professional/profile');
        return;
      }
      await authApi.connectTrust('linkedin', false);
      await refreshUser();
      setSuccessMsg('LinkedIn disconnected.');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to update LinkedIn connection.');
    } finally {
      setLinkingLinkedin(false);
    }
  };

  const buildPayload = (submitInquiry = false) => ({
    ...(form.full_name.trim() ? { full_name: form.full_name.trim() } : {}),
    ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
    ...(form.category_id ? { category_id: Number(form.category_id) } : {}),
    ...(form.qualification.trim() ? { qualification: form.qualification.trim() } : {}),
    ...(form.experience_mode === 'start_year' && form.experience_start_year
      ? {
          experience_start_year: Number(form.experience_start_year),
          experience_years: Math.max(0, Math.min(99, CURRENT_YEAR - Number(form.experience_start_year))),
        }
      : {
          experience_start_year: null,
          experience_years: Math.max(0, Math.min(99, Number(form.experience_years) || 0)),
        }),
    ...(form.city.trim() ? { city: form.city.trim() } : {}),
    ...(form.firm_name.trim() ? { firm_name: form.firm_name.trim() } : {}),
    ...(form.pan_number.trim() ? { pan_number: form.pan_number.trim().toUpperCase() } : {}),
    ...(form.gst_exempt
      ? {
          gst_number: '',
          gst_exempt: true,
          gst_exempt_reason: form.gst_exempt_reason || 'turnover_below_limit',
        }
      : {
          gst_exempt: false,
          ...(form.gst_number.trim() ? { gst_number: form.gst_number.trim().toUpperCase() } : {}),
        }),
    services_description: form.services_description.trim(),
    ...(form.ai_generated_profile.trim() ? { ai_generated_profile: form.ai_generated_profile.trim() } : {}),
    services_skills: form.services_skills,
    suggested_skills: form.suggested_skills,
    experience_overview: form.experience_overview.trim(),
    bio: form.experience_overview.trim(),
    achievements: form.achievements.trim(),
    work_experience: form.work_experience,
    certifications: form.certifications.trim(),
    state: form.state.trim(),
    country: form.country.trim() || 'India',
    pin_code: form.pin_code.trim(),
    address: form.address.trim(),
    remote_willing: Boolean(form.remote_willing),
    availability_type: form.availability_type,
    available_days: form.available_days,
    preferred_hours: form.preferred_hours,
    timezone: form.timezone,
    willing_to_travel: form.willing_to_travel,
    preferred_work_mode: form.preferred_work_mode,
    kyc_documents: form.kyc_documents,
    is_draft: !submitInquiry,
    ...(submitInquiry ? { submit_inquiry: true } : {}),
  });

  const getStepError = (targetStep, data = form) => {
    if (targetStep === 1) {
      if (!data.full_name?.trim() || data.full_name.trim().length < 2) {
        return 'Full Name is required (at least 2 characters).';
      }
      if (!data.qualification?.trim() || data.qualification.trim().length < 2) {
        return 'Qualification is mandatory (please type it manually).';
      }
      if (!data.phone?.trim() || !INDIAN_MOBILE_RE.test(data.phone.trim().replace(/\s+/g, ' '))) {
        return 'QC Check: Please enter a valid 10-digit Indian mobile number.';
      }
      if (!data.firm_name?.trim() || data.firm_name.trim().length < 2) {
        return 'Firm Name is mandatory (if you have no firm, enter your individual name).';
      }
      if (data.experience_mode === 'start_year') {
        const sy = Number(data.experience_start_year);
        if (!sy || sy < 1950 || sy > CURRENT_YEAR) {
          return `Please select a valid Start Year (1950–${CURRENT_YEAR}).`;
        }
      } else {
        const yrs = Number(data.experience_years);
        if (!Number.isInteger(yrs) || yrs < 0 || yrs > 99) {
          return 'QC Check: Years of experience must be a 2-digit whole number (0–99).';
        }
      }
      if (!data.pan_number?.trim() || !PAN_RE.test(data.pan_number.trim().toUpperCase())) {
        return 'QC Check: Please enter a valid 10-character PAN Number (e.g. ABCDE1234F).';
      }
      if (
        !data.gst_exempt &&
        (!data.gst_number?.trim() || !GSTIN_RE.test(data.gst_number.trim().toUpperCase()))
      ) {
        return 'QC Check: GSTIN is compulsory (enter a valid 15-character GSTIN or check "Exempt from GSTIN as of now").';
      }
      if (!data.pin_code?.trim() || !/^\d{6}$/.test(data.pin_code.trim())) {
        return 'Please enter a valid 6-digit PIN code to detect your location.';
      }
      if (!data.city?.trim() || data.city.trim().length < 2) {
        return 'Please enter your City / Location.';
      }
      if (!data.state?.trim()) {
        return 'Please enter your State (auto-filled from PIN code).';
      }
      if (
        data.availability_type !== 'Not Available' &&
        (!Array.isArray(data.available_days) || data.available_days.length === 0)
      ) {
        return 'Please select at least one Available Day.';
      }
    }
    if (targetStep === 2) {
      if (!Array.isArray(data.services_skills) || data.services_skills.length === 0) {
        return 'Please select or add at least one Service / Skill before continuing.';
      }
    }
    // Sections 3 (Experience) and 4 (Certificates) are optional; qualification is checked in section 1.
    return '';
  };

  // Optional sections count as done once something has been added.
  const isSectionDone = (n) => {
    if (n === 1 || n === 2) return !getStepError(n);
    if (n === 3) {
      return Boolean(
        form.experience_overview.trim() ||
          form.work_experience.length ||
          form.certifications.trim() ||
          form.achievements.trim()
      );
    }
    if (n === 4) return form.kyc_documents.length > 0;
    return false;
  };

  const saveProgress = async ({ submitInquiry = false } = {}) => {
    if (submitInquiry) {
      setShowErrors(true);
      for (const s of [1, 2]) {
        const err = getStepError(s);
        if (err) {
          const title = STEPS.find((x) => x.id === s)?.title;
          setErrorMsg(`${title}: ${err}`);
          setSuccessMsg('');
          scrollToSection(s);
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
      // The GST field is on this page, so ask about GST after any save (at most once per visit).
      const gstAsked = gst.ask(fresh);
      if (submitInquiry) {
        if (gstAsked) {
          redirectAfterGst.current = true;
          setSuccessMsg('Service Provider Inquiry submitted!');
        } else {
          setSuccessMsg('Service Provider Inquiry submitted! Redirecting to your dashboard...');
          setTimeout(() => navigate('/professional/dashboard', { replace: true }), 900);
        }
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

  const handleDraftExperience = async () => {
    const raw = form.experience_overview.trim();
    if (raw.length < 5) {
      setErrorMsg('Write a few words about your work experience first, then click Draft with AI.');
      return;
    }
    setDraftingExp(true);
    setErrorMsg('');
    try {
      const res = await aiApi.draftExperienceOverview({
        text: raw,
        qualification: form.qualification.trim(),
        experience_years: Number(form.experience_years) || 0,
      });
      if (res.draft) {
        updateField('experience_overview', res.draft);
        setSuccessMsg('Experience overview drafted by RightPro AI. Review and edit as needed.');
      }
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Could not draft experience overview.');
    } finally {
      setDraftingExp(false);
    }
  };

  const handleRedraftAchievements = async () => {
    const raw = form.achievements.trim();
    if (raw.length < 5) {
      setErrorMsg('Write a few words about your achievements first, then click Redraft with AI.');
      return;
    }
    setDraftingAch(true);
    setErrorMsg('');
    try {
      const res = await aiApi.redraftAchievement(raw);
      if (res.redrafted) {
        updateField('achievements', res.redrafted);
        setSuccessMsg('Achievements redrafted by RightPro AI. Review and edit as needed.');
      }
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Could not redraft achievements.');
    } finally {
      setDraftingAch(false);
    }
  };

  const handleAskThreeQuestions = async () => {
    const writeup = form.services_description.trim();
    if (writeup.length < 200) {
      setErrorMsg(`Please write at least 200 characters about your services & expertise (currently ${writeup.length}/200).`);
      return;
    }
    setAskingAi(true);
    setErrorMsg('');
    try {
      const res = await aiApi.profileQuestions(writeup);
      const items = Array.isArray(res.items) && res.items.length > 0
        ? res.items
        : (res.questions || []).map((q) => ({ question: q, options: [] }));
      setAiQuestions(items.slice(0, 3));
      setAiAnswers({});
      setAiProvider(res.provider || '');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to generate AI questions right now.');
    } finally {
      setAskingAi(false);
    }
  };

  const handleDraftFinalProfile = async () => {
    const writeup = form.services_description.trim();
    if (writeup.length < 200) {
      setErrorMsg(`Please write at least 200 characters first (${writeup.length}/200).`);
      return;
    }
    setDraftingProfile(true);
    setErrorMsg('');
    try {
      const qa = aiQuestions.map((q, idx) => ({
        question: q.question,
        answer: String(aiAnswers[idx] || '').trim(),
      }));
      const res = await aiApi.generateProfile({
        text: writeup,
        qa,
        basic_details: {
          full_name: form.full_name.trim(),
          qualification: form.qualification.trim(),
          firm_name: form.firm_name.trim(),
          experience_years: Number(form.experience_years) || 0,
          city: form.city.trim(),
          state: form.state.trim(),
        },
      });
      const suggested = Array.isArray(res.skills) ? res.skills.slice(0, 20) : [];
      const matchedCat = res.suggestedCategorySlug
        ? categories.find((c) => c.slug === res.suggestedCategorySlug)
        : null;
      setAiProvider(res.provider || '');
      setForm((prev) => ({
        ...prev,
        category_id: matchedCat ? String(matchedCat.id) : prev.category_id,
        ai_generated_profile: res.draft || prev.ai_generated_profile,
        suggested_skills: Array.from(new Set([...suggested, ...prev.suggested_skills])).slice(0, 20),
        services_skills: Array.from(new Set([...prev.services_skills, ...suggested.slice(0, 5)])).slice(0, 20),
      }));
      setSuccessMsg(
        `AI drafted your final profile and suggested ${suggested.length} relevant skills! Review and select up to 20 skills below.`
      );
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to draft final profile right now.');
    } finally {
      setDraftingProfile(false);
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

  const sectionErrors = { 1: getStepError(1), 2: getStepError(2) };
  const experienceLabel =
    form.experience_mode === 'start_year' && form.experience_start_year
      ? `Since ${form.experience_start_year} (${Math.max(0, CURRENT_YEAR - Number(form.experience_start_year))} years)`
      : form.experience_years === '' ? '' : `${form.experience_years} years`;

  // Section header: title, status pill, and (after a submit attempt) what is missing.
  const sectionHead = (n, title, sub, optional = false) => {
    const done = isSectionDone(n);
    const err = sectionErrors[n];
    return (
      <>
        <div className="sp-section-head">
          <h2 id={`${sectionId(n)}-title`}>
            {n}. {title}
          </h2>
          {n < 5 && (
            <span className={`sp-section-status ${done ? 'is-done' : optional ? 'is-optional' : 'is-todo'}`}>
              {done ? '✓ Complete' : optional ? 'Optional' : 'Required'}
            </span>
          )}
        </div>
        <p className="sp-inq-sub">{sub}</p>
        {showErrors && err && (
          <div className="rp-alert rp-alert-error sp-section-error" role="alert">
            <span>{err}</span>
          </div>
        )}
      </>
    );
  };

  return (
    <ProfessionalLayout>
      <div className="sp-inq-top-head">
        <div>
          <h1>
            Service Provider <span>Inquiry Form</span>
          </h1>
          <p>Fill in each section below, check the full review at the end, then submit for KYC verification.</p>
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

      <ProfilePhotoCard />

      {form.kyc_status === 'rejected' && form.kyc_remarks && (
        <div className="rp-alert rp-alert-error" role="alert">
          <span>
            <strong>KYC Rejected:</strong> {form.kyc_remarks}
          </span>
        </div>
      )}

      {loading ? (
        <div className="rp-skeleton" />
      ) : (
        <div className="sp-inq-layout">
          {/* Left section navigator: jumps to a section; highlights the one in view */}
          <aside className="sp-inq-sidebar">
            <nav className="sp-inq-side-card" aria-label="Form sections">
              <div className="sp-rzp-stepper">
                {STEPS.map((s) => {
                  const isDone = isSectionDone(s.id);
                  const isActive = activeSection === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setActiveSection(s.id);
                        scrollToSection(s.id);
                      }}
                      aria-current={isActive ? 'step' : undefined}
                      className={`sp-rzp-step ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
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
            </nav>

            <div className="sp-inq-side-card sp-inq-help" style={{ textAlign: 'center' }}>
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

          {/* Center: every section stacked, full review at the end */}
          <div className="sp-inq-main-stack">
            <section id={sectionId(1)} data-section="1" className="sp-inq-main-card sp-inq-section" aria-labelledby={`${sectionId(1)}-title`}>
                {sectionHead(1, 'Basic Details', 'Tell us about yourself, your practice, location and availability.')}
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
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <label htmlFor="email">Email Address * (Verification Compulsory)</label>
                      {user?.email_verified ? (
                        <small style={{ color: '#16a34a', fontWeight: 700 }}>✓ Verified</small>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSendVerifyEmail}
                          disabled={sendingVerify}
                          style={{ background: 'none', border: 'none', color: '#b45309', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                        >
                          {sendingVerify ? 'Sending…' : 'Verify Email →'}
                        </button>
                      )}
                    </div>
                    <input id="email" value={form.email} disabled />
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="qualification_step1">Qualification * (Mandatory — Manual Entry)</label>
                    <input
                      id="qualification_step1"
                      type="text"
                      value={form.qualification}
                      onChange={(e) => updateField('qualification', e.target.value)}
                      placeholder="e.g. Chartered Accountant (FCA), CS, LLB, MBA"
                    />
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="phone">
                      Phone Number *{' '}
                      {form.phone.trim() && (
                        <small style={{ color: INDIAN_MOBILE_RE.test(form.phone.trim().replace(/\s+/g, ' ')) ? '#16a34a' : '#dc2626' }}>
                          {INDIAN_MOBILE_RE.test(form.phone.trim().replace(/\s+/g, ' ')) ? '✓ Valid' : '✗ Enter 10-digit number'}
                        </small>
                      )}
                    </label>
                    <input
                      id="phone"
                      inputMode="tel"
                      value={form.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                      placeholder="e.g. 9876543210"
                    />
                  </div>
                  <div className="rp-form-field full-span">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <label htmlFor="firm_name">Firm / Practice Name *</label>
                      {form.full_name.trim() && form.firm_name !== form.full_name.trim() && (
                        <button
                          type="button"
                          onClick={() => updateField('firm_name', form.full_name.trim())}
                          style={{ background: 'none', border: 'none', color: '#1d4ed8', fontSize: '0.74rem', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                        >
                          Use my name
                        </button>
                      )}
                    </div>
                    <input
                      id="firm_name"
                      value={form.firm_name}
                      onChange={(e) => updateField('firm_name', e.target.value)}
                      placeholder="If not available, enter your individual name"
                    />
                  </div>
                  <div className="rp-form-field full-span">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <label>Experience * (Auto-increases every year)</label>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className={`rp-tab-btn ${form.experience_mode === 'years' ? 'is-active' : ''}`}
                          style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                          onClick={() => updateField('experience_mode', 'years')}
                        >
                          By Years (2-digit)
                        </button>
                        <button
                          type="button"
                          className={`rp-tab-btn ${form.experience_mode === 'start_year' ? 'is-active' : ''}`}
                          style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                          onClick={() => updateField('experience_mode', 'start_year')}
                        >
                          By Start Year
                        </button>
                      </div>
                    </div>
                    {form.experience_mode === 'start_year' ? (
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <select
                          aria-label="Practice start year"
                          value={form.experience_start_year}
                          onChange={(e) => {
                            const sy = e.target.value;
                            setForm((prev) => ({
                              ...prev,
                              experience_start_year: sy,
                              experience_years: sy ? Math.max(0, CURRENT_YEAR - Number(sy)) : prev.experience_years,
                            }));
                          }}
                          style={{ maxWidth: '180px' }}
                        >
                          <option value="">Select start year</option>
                          {START_YEARS.map((yr) => (
                            <option key={yr} value={yr}>
                              {yr}
                            </option>
                          ))}
                        </select>
                        {form.experience_start_year && (
                          <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#0b1d3a' }}>
                            = {Math.max(0, CURRENT_YEAR - Number(form.experience_start_year))} years (auto-updates in {CURRENT_YEAR + 1})
                          </span>
                        )}
                      </div>
                    ) : (
                      <input
                        id="experience_years"
                        type="text"
                        inputMode="numeric"
                        maxLength={2}
                        value={form.experience_years}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
                          updateField('experience_years', digits === '' ? '' : Number(digits));
                        }}
                        placeholder="e.g. 22 (2 digits max, auto-increases yearly)"
                        style={{ maxWidth: '240px' }}
                      />
                    )}
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="pan_number">
                      PAN Number *{' '}
                      {form.pan_number.trim() && (
                        <small style={{ color: PAN_RE.test(form.pan_number.trim().toUpperCase()) ? '#16a34a' : '#dc2626' }}>
                          {PAN_RE.test(form.pan_number.trim().toUpperCase()) ? '✓ Valid PAN' : '✗ Format: ABCDE1234F'}
                        </small>
                      )}
                    </label>
                    <input
                      id="pan_number"
                      maxLength={10}
                      value={form.pan_number}
                      onChange={(e) => updateField('pan_number', e.target.value.toUpperCase())}
                      placeholder="ABCDE1234F"
                    />
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="gst_number">
                      GSTIN * (Compulsory — or mark Exempt){' '}
                      {!form.gst_exempt && form.gst_number.trim() && (
                        <small style={{ color: GSTIN_RE.test(form.gst_number.trim().toUpperCase()) ? '#16a34a' : '#dc2626' }}>
                          {GSTIN_RE.test(form.gst_number.trim().toUpperCase()) ? '✓ Valid GSTIN' : '✗ 15-char GSTIN'}
                        </small>
                      )}
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', fontWeight: 500, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        style={{ width: 'auto' }}
                        checked={Boolean(form.gst_exempt)}
                        onChange={(e) => updateField('gst_exempt', e.target.checked)}
                      />
                      Exempt from GSTIN as of now (no pop-up reminder)
                    </label>
                    {form.gst_exempt ? (
                      <select
                        aria-label="GSTIN exemption reason"
                        value={form.gst_exempt_reason}
                        onChange={(e) => updateField('gst_exempt_reason', e.target.value)}
                      >
                        <option value="turnover_below_limit">i) Aggregate turnover is less than threshold</option>
                        <option value="exempt_service">ii) Service is exempt</option>
                        <option value="others">iii) Others</option>
                      </select>
                    ) : (
                      <input
                        id="gst_number"
                        maxLength={15}
                        value={form.gst_number}
                        onChange={(e) => updateField('gst_number', e.target.value.toUpperCase())}
                        placeholder="27ABCDE1234F1Z5"
                      />
                    )}
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="pin_code">PIN Code * {pinLoading ? '(detecting...)' : ''}</label>
                    <input
                      id="pin_code"
                      inputMode="numeric"
                      maxLength={6}
                      value={form.pin_code}
                      onChange={(e) => {
                        const pin = e.target.value.replace(/\D/g, '').slice(0, 6);
                        updateField('pin_code', pin);
                        if (pin.length === 6) lookupPin(pin);
                        else setPinStatus({ ok: true, text: '' });
                      }}
                      onBlur={() => {
                        if (form.pin_code.length === 6 && (!form.city || !form.state || /^\d{6}$/.test(form.city.trim()))) {
                          lookupPin(form.pin_code);
                        }
                      }}
                      placeholder="e.g. 400001"
                    />
                    {pinStatus.text && (
                      <small style={{ color: pinStatus.ok ? '#16a34a' : '#dc2626', fontWeight: 600 }}>
                        {pinStatus.text}
                      </small>
                    )}
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="city">City (Auto-filled from PIN) *</label>
                    <input
                      id="city"
                      value={form.city}
                      onChange={(e) => updateField('city', e.target.value)}
                      placeholder="Auto-filled from PIN code"
                    />
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="state_step1">State (Auto-filled from PIN) *</label>
                    <input
                      id="state_step1"
                      value={form.state}
                      onChange={(e) => updateField('state', e.target.value)}
                      placeholder="Auto-filled from PIN code"
                    />
                  </div>
                  <div className="rp-form-field">
                    <label htmlFor="country_step1">Country</label>
                    <input
                      id="country_step1"
                      value={form.country}
                      onChange={(e) => updateField('country', e.target.value)}
                      placeholder="India"
                    />
                  </div>
                  <div className="rp-form-field full-span">
                    <label htmlFor="address_step1">Address (One line — Optional)</label>
                    <input
                      id="address_step1"
                      maxLength={300}
                      value={form.address}
                      onChange={(e) => updateField('address', e.target.value)}
                      placeholder="Office / street / landmark (optional)"
                    />
                  </div>

                  <div className="rp-form-field full-span" style={{ paddingTop: '6px', borderTop: '1px solid #f1f5f9' }}>
                    <strong style={{ fontSize: '0.92rem', color: '#0b1d3a' }}>Availability</strong>
                  </div>
                  <div className="rp-form-field full-span">
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 500 }}>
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
                    <label>Available Days *</label>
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
                  <div className="rp-form-field full-span">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        flexWrap: 'wrap',
                        padding: '12px 14px',
                        borderRadius: '10px',
                        border: '1px solid #e2e8f0',
                        background: '#f8fafc',
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '0.88rem', color: '#0b1d3a' }}>Connect with LinkedIn (Optional)</strong>
                        <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                          Adds +25 Trust Score points and boosts your Profile Strength.
                        </p>
                      </div>
                      <button
                        type="button"
                        className={user?.linkedin_connected ? 'rp-btn-outline' : 'rp-btn-navy'}
                        disabled={linkingLinkedin || (!user?.linkedin_connected && !LINKEDIN_ENABLED)}
                        onClick={handleToggleLinkedin}
                      >
                        {linkingLinkedin
                          ? 'Updating…'
                          : user?.linkedin_connected
                          ? '✓ LinkedIn Connected'
                          : LINKEDIN_ENABLED
                          ? 'Connect LinkedIn'
                          : 'LinkedIn (coming soon)'}
                      </button>
                    </div>
                  </div>
                </div>
                <div className="sp-ai-callout">
                  <strong>We use AI to understand your requirement</strong>
                  Our AI will analyse your input and suggest the most relevant skills and services.
                </div>
            </section>

            <section id={sectionId(2)} data-section="2" className="sp-inq-main-card sp-inq-section" aria-labelledby={`${sectionId(2)}-title`}>
                {sectionHead(
                  2,
                  'Services & Skills',
                  'Write at least 200 characters about your work. RightPro AI will ask 3 quick questions, draft your final profile, and suggest up to 20 relevant skills.'
                )}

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
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <label htmlFor="services_desc">Brief Activities / Services Write-up *</label>
                    <small
                      style={{
                        fontWeight: 700,
                        color: form.services_description.trim().length >= 200 ? '#16a34a' : '#b45309',
                      }}
                    >
                      {form.services_description.trim().length}/200 min • max 2000
                      {form.services_description.trim().length >= 200 ? ' ✓' : ''}
                    </small>
                  </div>
                  <p style={{ margin: '2px 0 6px', fontSize: '0.78rem', color: '#64748b' }}>
                    Write in detail — a single line will not build a strong profile. AI combines this write-up with your
                    Basic Details to draft your profile and suggest up to 20 skills.
                  </p>
                  <textarea
                    id="services_desc"
                    rows="5"
                    maxLength={2000}
                    value={form.services_description}
                    onChange={(e) => updateField('services_description', e.target.value)}
                    placeholder="Write at least 200 characters about your practice, core services, typical clients, industries served, filings/representation you handle, and how you work..."
                  />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', margin: '12px 0' }}>
                  {EXAMPLE_PROMPTS.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      className="sp-example-chip"
                      onClick={() =>
                        updateField(
                          'services_description',
                          form.services_description.trim()
                            ? `${form.services_description.trim()} ${ex}`
                            : ex
                        )
                      }
                    >
                      + {ex}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', margin: '14px 0' }}>
                  {serviceTab === 'ai' ? (
                    <button
                      type="button"
                      className="rp-btn-gold"
                      onClick={handleAskThreeQuestions}
                      disabled={askingAi}
                    >
                      {askingAi ? 'Generating 3 Questions...' : 'Step 1: Ask 3 AI Questions →'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="rp-btn-gold"
                      onClick={handleSuggestSkills}
                      disabled={suggesting}
                    >
                      {suggesting ? 'Analyzing with AI...' : 'Suggest up to 20 Skills'}
                    </button>
                  )}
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

                {serviceTab === 'ai' && aiQuestions.length > 0 && (
                  <div
                    style={{
                      margin: '16px 0',
                      padding: '16px',
                      borderRadius: '12px',
                      background: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                    }}
                  >
                    <strong style={{ color: '#0b1d3a', fontSize: '0.94rem' }}>
                      Step 2: Answer these 3 quick AI questions
                    </strong>
                    {aiQuestions.map((item, idx) => (
                      <div key={item.question} className="rp-form-field" style={{ gap: '6px' }}>
                        <label style={{ fontSize: '0.84rem' }}>
                          {idx + 1}. {item.question}
                        </label>
                        {Array.isArray(item.options) && item.options.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {item.options.map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => setAiAnswers((prev) => ({ ...prev, [idx]: opt }))}
                                className={`sp-skill-chip ${aiAnswers[idx] === opt ? 'is-selected' : ''}`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        )}
                        <input
                          type="text"
                          value={aiAnswers[idx] || ''}
                          onChange={(e) => setAiAnswers((prev) => ({ ...prev, [idx]: e.target.value }))}
                          placeholder="Tap an option above or type your answer..."
                        />
                      </div>
                    ))}
                    <div>
                      <button
                        type="button"
                        className="rp-btn-navy"
                        onClick={handleDraftFinalProfile}
                        disabled={draftingProfile}
                      >
                        {draftingProfile
                          ? 'Drafting Profile & Suggesting Skills...'
                          : 'Step 3: Draft Final Profile & Suggest Skills (up to 20)'}
                      </button>
                    </div>
                  </div>
                )}

                {form.ai_generated_profile && (
                  <div
                    className="rp-form-field"
                    style={{
                      margin: '16px 0',
                      padding: '14px',
                      borderRadius: '12px',
                      background: '#fbf5e8',
                      border: '1px solid #f1e2bf',
                    }}
                  >
                    <label htmlFor="ai_final_profile">AI-Drafted Final Profile Summary (Editable)</label>
                    <textarea
                      id="ai_final_profile"
                      rows="5"
                      maxLength={3000}
                      value={form.ai_generated_profile}
                      onChange={(e) => updateField('ai_generated_profile', e.target.value)}
                    />
                  </div>
                )}

                <div style={{ marginTop: '14px' }}>
                  <strong style={{ fontSize: '0.85rem', display: 'block', marginBottom: '8px' }}>
                    Selected &amp; Suggested Skills (up to 20 — click to toggle): ({form.services_skills.length}/20)
                  </strong>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {Array.from(new Set([...form.suggested_skills, ...form.services_skills]))
                      .slice(0, 30)
                      .map((skill) => {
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
                      })}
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

            </section>

            <section id={sectionId(3)} data-section="3" className="sp-inq-main-card sp-inq-section" aria-labelledby={`${sectionId(3)}-title`}>
                {sectionHead(
                  3,
                  'Experience',
                  'Optional — your work history, certifications and achievements. Qualification and years of experience are in Basic Details.',
                  true
                )}

                <div className="rp-form-grid">
                  <div className="rp-form-field full-span">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <label htmlFor="exp_overview">Experience Overview (Optional)</label>
                      <button
                        type="button"
                        className="bp-ai-draft-btn"
                        onClick={handleDraftExperience}
                        disabled={draftingExp}
                      >
                        {draftingExp ? 'Drafting…' : '✨ Draft with AI'}
                      </button>
                    </div>
                    <textarea
                      id="exp_overview"
                      rows="4"
                      maxLength={2000}
                      value={form.experience_overview}
                      onChange={(e) => updateField('experience_overview', e.target.value)}
                      placeholder="Optional — add achievements or anything you want to share with service receivers to strengthen your profile."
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
                  <label htmlFor="certifications">Certifications &amp; Memberships (Optional)</label>
                  <input
                    id="certifications"
                    value={form.certifications}
                    onChange={(e) => updateField('certifications', e.target.value)}
                    placeholder="e.g. CA, DISA, Registered GST Practitioner"
                  />
                </div>

                <div className="rp-form-field" style={{ marginTop: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <label htmlFor="achievements_overview">Achievements Overview (Optional)</label>
                    <button
                      type="button"
                      className="bp-ai-draft-btn"
                      onClick={handleRedraftAchievements}
                      disabled={draftingAch}
                    >
                      {draftingAch ? 'Redrafting…' : '✨ Redraft with AI'}
                    </button>
                  </div>
                  <textarea
                    id="achievements_overview"
                    rows="3"
                    maxLength={2000}
                    value={form.achievements}
                    onChange={(e) => updateField('achievements', e.target.value)}
                    placeholder="Mention any notable achievements, awards, or key engagements in your own words — click Redraft with AI to polish into crisp executive points."
                  />
                </div>

            </section>

            <section id={sectionId(4)} data-section="4" className="sp-inq-main-card sp-inq-section" aria-labelledby={`${sectionId(4)}-title`}>
                {sectionHead(
                  4,
                  'Certificates / Degrees',
                  'Upload educational qualifications, professional certificates, or licenses (optional) to strengthen your profile.',
                  true
                )}
                <div className="rp-alert rp-alert-warn" role="note" style={{ marginBottom: '14px' }}>
                  <span>
                    <strong>Privacy &amp; RightPro Verification:</strong> We will <strong>not share this certificate with
                    any person</strong>. If you upload your certificate, your profile will be{' '}
                    <strong>more visible to service requirers</strong>, and it will be{' '}
                    <strong>verified by RightPro</strong>.
                  </span>
                </div>

                <div className="sp-dropzone">
                  <p style={{ margin: '0 0 10px', fontWeight: 600 }}>
                    Upload Certificates / Degrees — Optional (PDF, JPG, PNG — max 5 MB per file)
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
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '0.9rem' }}>
                      Uploaded Documents ({form.kyc_documents.length})
                    </strong>
                    {form.kyc_documents.length > 0 && (
                      <span
                        className={`rp-badge ${
                          form.kyc_status === 'approved'
                            ? 'badge-green'
                            : form.kyc_status === 'rejected'
                            ? 'badge-red'
                            : 'badge-amber'
                        }`}
                      >
                        {form.kyc_status === 'approved'
                          ? 'Verified by RightPro'
                          : form.kyc_status === 'rejected'
                          ? 'Rejected by RightPro'
                          : 'Pending RightPro Verification'}
                      </span>
                    )}
                  </div>
                  {form.kyc_documents.length > 0 && form.kyc_status === 'rejected' && form.kyc_remarks && (
                    <p style={{ margin: '6px 0 0', fontSize: '0.82rem', color: '#b91c1c', fontWeight: 600 }}>
                      Remarks: {form.kyc_remarks}
                    </p>
                  )}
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

            </section>

            <section id={sectionId(5)} data-section="5" className="sp-inq-main-card sp-inq-section sp-review" aria-labelledby={`${sectionId(5)}-title`}>
              {sectionHead(5, 'Review & Submit', 'Here is everything you have entered. Use Edit to jump back to any section, then submit.')}

              <ReviewGroup title="Basic Details" section={1} error={showErrors ? sectionErrors[1] : ''}>
                <ReviewRow label="Full Name" value={form.full_name.trim()} required />
                <ReviewRow
                  label="Email"
                  value={form.email ? `${form.email}${user?.email_verified ? ' (verified)' : ' (not verified)'}` : ''}
                  required
                />
                <ReviewRow label="Phone" value={form.phone.trim()} required />
                <ReviewRow label="Qualification" value={form.qualification.trim()} required />
                <ReviewRow label="Firm / Practice Name" value={form.firm_name.trim()} required />
                <ReviewRow label="Experience" value={experienceLabel} required />
                <ReviewRow label="PAN" value={form.pan_number.trim()} required />
                <ReviewRow
                  label="GSTIN"
                  value={
                    form.gst_exempt
                      ? `Exempt — ${GST_EXEMPT_REASONS[form.gst_exempt_reason] || 'Others'}`
                      : form.gst_number.trim()
                  }
                  required
                />
                <ReviewRow label="LinkedIn" value={user?.linkedin_connected ? 'Connected' : 'Not connected'} />
              </ReviewGroup>

              <ReviewGroup title="Location" section={1}>
                <ReviewRow label="PIN Code" value={form.pin_code.trim()} required />
                <ReviewRow label="City" value={form.city.trim()} required />
                <ReviewRow label="State" value={form.state.trim()} required />
                <ReviewRow label="Country" value={form.country.trim() || 'India'} />
                <ReviewRow label="Address" value={form.address.trim()} wide />
              </ReviewGroup>

              <ReviewGroup title="Availability" section={1}>
                <ReviewRow label="Availability Type" value={form.availability_type} required />
                <ReviewRow
                  label="Available Days"
                  value={DAYS.filter((d) => form.available_days.includes(d)).join(', ')}
                  required={form.availability_type !== 'Not Available'}
                />
                <ReviewRow label="Working Hours" value={form.preferred_hours.trim()} />
                <ReviewRow label="Clients from Other Cities" value={form.remote_willing ? 'Yes' : 'No'} />
                <ReviewRow label="Willing to Travel" value={form.willing_to_travel} />
                <ReviewRow label="Work Mode" value={form.preferred_work_mode} />
              </ReviewGroup>

              <ReviewGroup title="Services & Skills" section={2} error={showErrors ? sectionErrors[2] : ''}>
                <ReviewRow
                  label={`Skills (${form.services_skills.length})`}
                  value={
                    form.services_skills.length > 0 ? (
                      <span className="sp-review-chips">
                        {form.services_skills.map((sk) => (
                          <span key={sk} className="sp-review-chip">
                            {sk}
                          </span>
                        ))}
                      </span>
                    ) : (
                      ''
                    )
                  }
                  required
                  wide
                />
                <ReviewRow
                  label="Services Write-up"
                  value={form.services_description.trim() && <span className="sp-review-text">{form.services_description.trim()}</span>}
                  wide
                />
                <ReviewRow
                  label="AI-Drafted Profile"
                  value={form.ai_generated_profile.trim() && <span className="sp-review-text">{form.ai_generated_profile.trim()}</span>}
                  wide
                />
              </ReviewGroup>

              <ReviewGroup title="Experience" section={3}>
                <ReviewRow
                  label="Experience Overview"
                  value={form.experience_overview.trim() && <span className="sp-review-text">{form.experience_overview.trim()}</span>}
                  wide
                />
                <ReviewRow
                  label={`Work Experience (${form.work_experience.length})`}
                  value={
                    form.work_experience.length > 0 ? (
                      <ul className="sp-review-list">
                        {form.work_experience.map((exp, idx) => (
                          <li key={idx}>
                            <strong>{exp.designation}</strong>, {exp.organisation}
                            {exp.from_year || exp.to_year ? ` (${exp.from_year || '—'} – ${exp.to_year || '—'})` : ''}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      ''
                    )
                  }
                  wide
                />
                <ReviewRow label="Certifications & Memberships" value={form.certifications.trim()} wide />
                <ReviewRow
                  label="Achievements"
                  value={form.achievements.trim() && <span className="sp-review-text">{form.achievements.trim()}</span>}
                  wide
                />
              </ReviewGroup>

              <ReviewGroup title="Certificates / Degrees" section={4}>
                <ReviewRow
                  label={`Documents (${form.kyc_documents.length})`}
                  value={
                    form.kyc_documents.length > 0 ? (
                      <ul className="sp-review-list">
                        {form.kyc_documents.map((doc) => (
                          <li key={doc.filePath}>{doc.fileName}</li>
                        ))}
                      </ul>
                    ) : (
                      ''
                    )
                  }
                  wide
                />
              </ReviewGroup>

              <div className="sp-review-submit">
                <p>
                  By submitting, your profile goes to RightPro for KYC verification. You can still edit it later.
                </p>
                <button
                  type="button"
                  className="rp-btn-gold"
                  onClick={() => saveProgress({ submitInquiry: true })}
                  disabled={saving || uploading}
                >
                  {saving ? 'Submitting...' : 'Submit Inquiry'}
                </button>
              </div>
            </section>

            {/* Always-visible actions and messages while scrolling through the form */}
            <div className="sp-inq-actionbar">
              <div className="sp-inq-actionbar-msg">
                {errorMsg ? (
                  <span className="is-error" role="alert">
                    {errorMsg}
                  </span>
                ) : successMsg ? (
                  <span className="is-success" role="status">
                    {successMsg}
                  </span>
                ) : (
                  <span className="is-hint">
                    {STEPS.filter((x) => isSectionDone(x.id)).length} of 4 sections complete · changes are saved
                    only when you click Save
                  </span>
                )}
              </div>
              <div className="sp-inq-actionbar-btns">
                <button
                  type="button"
                  className="rp-btn-outline"
                  onClick={() => saveProgress({ submitInquiry: false })}
                  disabled={saving || uploading}
                >
                  {saving ? 'Saving...' : 'Save as Draft'}
                </button>
                <button
                  type="button"
                  className="rp-btn-navy"
                  onClick={() => {
                    setActiveSection(5);
                    scrollToSection(5);
                  }}
                >
                  Review &amp; Submit ↓
                </button>
              </div>
            </div>
          </div>

          {/* Right Inquiry Summary */}
          <aside className="sp-inq-summary">
            <div className="sp-inq-side-card">
              <strong style={{ display: 'block', fontSize: '0.94rem', marginBottom: '10px' }}>
                Your Inquiry Summary
              </strong>
              <div className="sp-summary-row">
                <span>Qualification</span>
                <span className={`sp-summary-status ${form.qualification.trim() ? 'status-added' : 'status-missing'}`}>
                  {form.qualification.trim() ? 'Completed' : 'Not added'}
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
