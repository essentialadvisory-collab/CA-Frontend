import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { aiApi, ApiClientError, getStoredToken, profilesApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import CategorySelect from '../../Components/CategorySelect';
import { categoryLabel } from '../../lib/categories';
import { AiThinking, FlowAside, FlowError, FlowProgress, QuestionCard, SkillChips } from './flowShared';
import {
  answerText,
  emptyAnswer,
  clearFlow,
  loadFlow,
  onCtrlEnter,
  resolveCategoryId,
  saveFlow,
  useCategories,
} from './flowUtils';
import './AiFlow.css';

const FLOW_KEY = 'rightpro_flow_professional';
const RETURN_PATH = '/join-professional';

const STEPS = [
  { id: 'describe', label: 'Your expertise' },
  { id: 'questions', label: 'Quick questions' },
  { id: 'profile', label: 'Your profile' },
  { id: 'review', label: 'Create account' },
];

const EXAMPLES = [
  'CA with 8 years in GST, income tax and statutory audits for SMEs in Pune',
  'Company Secretary handling ROC filings and incorporations for startups',
  'Corporate lawyer drafting contracts and handling NCLT matters in Delhi',
  'CMA offering cost audits and MIS reporting for manufacturing companies',
];

const GUIDANCE =
  'Describe your professional background, qualification, firm or practice profile, location and years of experience. Tell us about the services you offer, areas of specialization, industries and types of clients you serve, notable assignments, achievements, certifications and what makes you stand out from others. You may also mention your team strength, geographical reach and whether you provide online or onsite services. Share as much relevant information as possible so that RIGHTPRO AI can create your professional profile and connect you with suitable business opportunities.';

const MIN_WORDS = 20;
const wordCount = (text) => (String(text).trim().match(/[\p{L}\p{N}][\p{L}\p{N}'&.-]*/gu) || []).length;
const paragraphs = (text) =>
  String(text || '')
    .split(/\n\s*\n|\n/)
    .map((p) => p.trim())
    .filter(Boolean);
const initials = (name) =>
  String(name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'RP';

const ASIDE_POINTS = [
  { title: 'Free to join', text: 'Create your profile and receive matched leads at no cost.' },
  { title: 'Relevant B2B work', text: 'Requirements are matched to your category and skills.' },
  { title: 'Profile in minutes', text: 'RightPro AI writes a client-ready profile from your answers.' },
  { title: 'One email, two modes', text: 'Switch between working and hiring in one click.' },
];

function freshState() {
  return {
    step: 'describe',
    description: '',
    items: [],
    itemsFor: '',
    answers: [],
    qIndex: 0,
    bio: '',
    draftFor: '',
    suggestedSlug: '',
    categoryId: '',
    skillOptions: [],
    skills: [],
    qualification: '',
    experienceYears: '',
    city: '',
    confirmed: false,
    submitAfterAuth: false,
  };
}

export default function JoinProfessionalFlow() {
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading, switchRole } = useAuth();
  const categories = useCategories();

  const [state, setState] = useState(() => {
    const saved = loadFlow(FLOW_KEY);
    if (!saved?.description) return freshState();
    // Only auto-save after sign-up if the visitor actually came back logged in.
    return { ...freshState(), ...saved, submitAfterAuth: Boolean(saved.submitAfterAuth && getStoredToken()) };
  });
  const [busy, setBusy] = useState(''); // '', 'questions', 'draft', 'saving'
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const autoSaved = useRef(false);

  useEffect(() => {
    if (!done) saveFlow(FLOW_KEY, state);
  }, [state, done]);


  const categoryId = resolveCategoryId(state, categories);

  const update = (patch) => {
    setState((s) => ({ ...s, ...patch }));
    setError('');
  };
  const goTo = (step) => update({ step });

  /* ---------- Step 1: expertise → AI questions ---------- */
  const submitDescription = async () => {
    const description = state.description.trim();
    const words = wordCount(description);
    if (words < MIN_WORDS) {
      setError(`Please tell us a little more: at least ${MIN_WORDS} words (you have ${words}). Use the guide above.`);
      return;
    }
    if (state.itemsFor === description && state.items.length) {
      goTo('questions');
      return;
    }
    setBusy('questions');
    setError('');
    try {
      const res = await aiApi.profileQuestions(description);
      const items = (res.items || []).filter((i) => i.options?.length);
      if (items.length === 0) {
        update({ items: [], itemsFor: description, answers: [], qIndex: 0 });
        await generateProfile({ ...state, description, items: [], answers: [] });
        return;
      }
      update({
        items,
        itemsFor: description,
        answers: items.map(() => emptyAnswer()),
        qIndex: 0,
        step: 'questions',
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not reach RightPro AI. Please try again.');
    } finally {
      setBusy('');
    }
  };

  /* ---------- Step 2: answers → AI profile ---------- */
  const generateProfile = async (snapshot, { force = false } = {}) => {
    const qa = snapshot.items
      .map((item, i) => ({ question: item.question, answer: answerText(snapshot.answers[i]) }))
      .filter((x) => x.answer);
    const key = JSON.stringify([snapshot.description.trim(), qa]);
    if (!force && snapshot.draftFor === key && snapshot.bio) {
      goTo('profile');
      return;
    }
    setBusy('draft');
    setError('');
    try {
      const res = await aiApi.generateProfile({ text: snapshot.description.trim(), qa });
      const aiSkills = (res.skills || []).slice(0, 10);
      // Pre-fill years of experience when the user stated it (e.g. "8 years").
      const years = snapshot.description.match(/(\d{1,2})\s*\+?\s*(?:years|yrs)/i)?.[1] || '';
      setState((s) => ({
        ...s,
        step: 'profile',
        bio: (res.draft || s.description).slice(0, 2000),
        draftFor: key,
        suggestedSlug: res.suggestedCategorySlug || '',
        categoryId: '',
        skillOptions: aiSkills,
        skills: aiSkills,
        experienceYears: s.experienceYears || years,
      }));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not write your profile. Please try again.');
    } finally {
      setBusy('');
    }
  };

  const setAnswer = (value) => {
    const answers = [...state.answers];
    answers[state.qIndex] = value;
    update({ answers });
  };

  const nextQuestion = (skip = false) => {
    let answers = state.answers;
    if (skip) {
      answers = [...state.answers];
      answers[state.qIndex] = emptyAnswer();
    }
    if (state.qIndex < state.items.length - 1) {
      update({ answers, qIndex: state.qIndex + 1 });
    } else {
      const snapshot = { ...state, answers };
      update({ answers });
      generateProfile(snapshot);
    }
  };

  const prevQuestion = () => {
    if (state.qIndex > 0) update({ qIndex: state.qIndex - 1 });
    else goTo('describe');
  };

  /* ---------- Step 3 validation ---------- */
  const submitProfile = () => {
    if (state.bio.trim().length < 30) return setError('Please write a profile summary (at least 30 characters).');
    if (!categoryId) return setError('Please choose your professional category.');
    if (state.skills.length === 0) return setError('Please select at least one skill.');
    const years = state.experienceYears === '' ? null : Number(state.experienceYears);
    if (years !== null && (!Number.isInteger(years) || years < 0 || years > 60)) {
      return setError('Years of experience must be a whole number between 0 and 60.');
    }
    if (state.qualification.trim() && state.qualification.trim().length < 2) {
      return setError('Please enter a valid qualification.');
    }
    if (state.city.trim() && state.city.trim().length < 2) return setError('Please enter a valid city.');
    goTo('review');
  };

  /* ---------- Step 4: account + save ---------- */
  const saveProfile = useCallback(
    async (snapshot) => {
      setBusy('saving');
      setError('');
      try {
        if (user?.role === 'admin') {
          throw new ApiClientError('Admin accounts cannot create a professional profile.', 403);
        }
        if (user?.role !== 'professional') await switchRole('professional');

        const bio = snapshot.bio.trim().slice(0, 2000);
        await profilesApi.updateMyProfessionalProfile({
          category_id: Number(resolveCategoryId(snapshot, categories)),
          bio,
          ai_generated_profile: bio,
          services_description: snapshot.description.trim().slice(0, 2000),
          services_skills: snapshot.skills,
          suggested_skills: snapshot.skills,
          ...(snapshot.experienceYears !== '' ? { experience_years: Number(snapshot.experienceYears) } : {}),
          ...(snapshot.qualification.trim() ? { qualification: snapshot.qualification.trim() } : {}),
          ...(snapshot.city.trim() ? { city: snapshot.city.trim() } : {}),
        });
        clearFlow(FLOW_KEY);
        setDone(true);
      } catch (err) {
        setState((s) => ({ ...s, step: 'review', submitAfterAuth: false }));
        setError(err instanceof ApiClientError ? err.message : 'Failed to save your profile. Please try again.');
      } finally {
        setBusy('');
      }
    },
    [user, switchRole, categories]
  );

  const handleCreate = () => {
    if (!state.confirmed) {
      setError('Please confirm the details and accept the User Agreement, Terms & Conditions and Privacy Policy.');
      return;
    }
    if (!isAuthenticated) {
      saveFlow(FLOW_KEY, { ...state, submitAfterAuth: true });
      navigate(`/login/professional?mode=register&next=${encodeURIComponent(RETURN_PATH)}`);
      return;
    }
    saveProfile(state);
  };

  // Back from sign-up/login: save the drafted profile automatically.
  useEffect(() => {
    if (authLoading || !isAuthenticated || !state.submitAfterAuth || autoSaved.current) return;
    autoSaved.current = true;
    const snapshot = { ...state, submitAfterAuth: false, step: 'review' };
    setState(snapshot);
    saveProfile(snapshot);
  }, [authLoading, isAuthenticated, state, saveProfile]);

  const startOver = () => {
    clearFlow(FLOW_KEY);
    setState(freshState());
    setError('');
  };

  const stepIndex = STEPS.findIndex((s) => s.id === state.step);
  const selectedCategoryName = categoryLabel(categories, categoryId);
  const descWords = wordCount(state.description);

  if (done) {
    return (
      <div className="af-page">
        <div className="af-done">
          <div className="af-done-icon" aria-hidden="true">
            ✓
          </div>
          <h1>Your professional profile is ready!</h1>
          <p>
            One last step: complete KYC verification so businesses can trust your profile and you start receiving
            matched requirements.
          </p>
          <div className="af-done-actions">
            <Link to="/professional/profile" className="af-btn af-btn-gold">
              Complete KYC verification →
            </Link>
            <Link to="/professional/dashboard" className="af-btn af-btn-ghost">
              Go to my dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="af-page">
      <div className="af-wrap">
        <main className="af-card">
          <FlowProgress index={stepIndex} total={STEPS.length} label={STEPS[stepIndex]?.label} />

          {state.step !== 'describe' && !busy && (
            <div className="af-notice af-notice-quiet">
              Not you, or want a fresh start?{' '}
              <button type="button" className="af-link" onClick={startOver}>
                Start over
              </button>
            </div>
          )}

          {busy === 'questions' && <AiThinking text="Reading about your expertise and preparing 3 quick questions…" />}
          {busy === 'draft' && <AiThinking text="Writing your client-ready profile and picking your skills…" />}
          {busy === 'saving' && <AiThinking text="Saving your professional profile…" />}

          {!busy && state.step === 'describe' && (
            <section>
              <h1 className="af-title">Tell us about your expertise.</h1>
              <div className="af-guide" role="note">
                <span className="af-guide-icon" aria-hidden="true">
                  ✦
                </span>
                <div>
                  <strong>What to write</strong>
                  <p>{GUIDANCE}</p>
                </div>
              </div>
              <textarea
                className="af-textarea"
                autoFocus
                value={state.description}
                maxLength={2000}
                placeholder="e.g. I'm a Chartered Accountant with 8 years of experience, running a 5-member firm in Pune. I handle GST, income tax and statutory audits for manufacturing SMEs and startups, online and onsite across Maharashtra..."
                onChange={(e) => update({ description: e.target.value })}
                onKeyDown={onCtrlEnter(submitDescription)}
              />
              <div className="af-textarea-meta">
                <span className={descWords >= MIN_WORDS ? 'af-count-ok' : ''}>
                  {descWords} words{descWords >= MIN_WORDS ? ' ✓' : ` (min ${MIN_WORDS})`}
                </span>
                <span>{state.description.length}/2000</span>
              </div>
              <div className="af-examples">
                <span>Try:</span>
                {EXAMPLES.map((ex) => (
                  <button key={ex} type="button" className="af-example" onClick={() => update({ description: ex })}>
                    {ex}
                  </button>
                ))}
              </div>
              <FlowError message={error} />
              <div className="af-actions">
                <span className="af-hint">
                  Press <kbd>Ctrl</kbd> + <kbd>Enter</kbd>
                </span>
                <button type="button" className="af-btn af-btn-gold" onClick={submitDescription}>
                  Next →
                </button>
              </div>
            </section>
          )}

          {!busy && state.step === 'questions' && state.items[state.qIndex] && (
            <section>
              <h1 className="af-title">A few quick questions</h1>
              <p className="af-sub">Your answers help us build a stronger profile and match better leads.</p>
              <blockquote className="af-quote">{state.description}</blockquote>
              <QuestionCard
                item={state.items[state.qIndex]}
                index={state.qIndex}
                total={state.items.length}
                answer={state.answers[state.qIndex] || emptyAnswer()}
                onChange={setAnswer}
              />
              <FlowError message={error} />
              <div className="af-actions">
                <button type="button" className="af-btn af-btn-ghost" onClick={prevQuestion}>
                  ← Back
                </button>
                <div className="af-actions-right">
                  <button type="button" className="af-btn af-btn-text" onClick={() => nextQuestion(true)}>
                    Skip
                  </button>
                  <button
                    type="button"
                    className="af-btn af-btn-gold"
                    disabled={!answerText(state.answers[state.qIndex])}
                    onClick={() => nextQuestion(false)}
                  >
                    {state.qIndex < state.items.length - 1 ? 'Next →' : 'Build my profile →'}
                  </button>
                </div>
              </div>
            </section>
          )}

          {!busy && state.step === 'profile' && (
            <section>
              <h1 className="af-title">Here&apos;s your professional profile!</h1>
              <p className="af-sub">
                RightPro AI rewrote your details into a professional profile. Keep a blank line between paragraphs;
                edit anything you like.
              </p>

              <label className="af-label" htmlFor="af-bio">
                Profile summary
              </label>
              <textarea
                id="af-bio"
                className="af-textarea af-textarea-lg"
                value={state.bio}
                maxLength={2000}
                onChange={(e) => update({ bio: e.target.value })}
              />
              <div className="af-textarea-meta">
                <button type="button" className="af-link" onClick={() => generateProfile(state, { force: true })}>
                  ↻ Rewrite with AI
                </button>
                <span>{state.bio.length}/2000</span>
              </div>

              <label className="af-label" htmlFor="af-category">
                Professional category
              </label>
              <CategorySelect
                id="af-category"
                className="af-input"
                categories={categories}
                value={categoryId}
                onChange={(value) => update({ categoryId: value })}
              />

              <span className="af-label">Your skills</span>
              <SkillChips
                options={state.skillOptions}
                selected={state.skills}
                onChange={(skills) => update({ skills })}
              />

              <div className="af-row af-row-3">
                <div>
                  <label className="af-label" htmlFor="af-qual">
                    Qualification <small>(optional)</small>
                  </label>
                  <input
                    id="af-qual"
                    className="af-input"
                    value={state.qualification}
                    maxLength={150}
                    placeholder="e.g. CA, B.Com"
                    onChange={(e) => update({ qualification: e.target.value })}
                  />
                </div>
                <div>
                  <label className="af-label" htmlFor="af-years">
                    Years of experience
                  </label>
                  <input
                    id="af-years"
                    className="af-input"
                    type="number"
                    min="0"
                    max="60"
                    value={state.experienceYears}
                    onChange={(e) => update({ experienceYears: e.target.value })}
                  />
                </div>
                <div>
                  <label className="af-label" htmlFor="af-city">
                    City <small>(optional)</small>
                  </label>
                  <input
                    id="af-city"
                    className="af-input"
                    value={state.city}
                    maxLength={100}
                    placeholder="e.g. Pune"
                    onChange={(e) => update({ city: e.target.value })}
                  />
                </div>
              </div>

              <FlowError message={error} />
              <div className="af-actions">
                <button type="button" className="af-btn af-btn-ghost" onClick={() => goTo(state.items.length ? 'questions' : 'describe')}>
                  ← Back
                </button>
                <button type="button" className="af-btn af-btn-gold" onClick={submitProfile}>
                  Next →
                </button>
              </div>
            </section>
          )}

          {!busy && state.step === 'review' && (
            <section>
              <h1 className="af-title">{isAuthenticated ? 'Save your profile' : 'Create your professional account'}</h1>
              <p className="af-sub">Here&apos;s how businesses will see you.</p>

              <article className="af-profile-card">
                <header className="af-profile-head">
                  <span className="af-profile-avatar" aria-hidden="true">
                    {initials(user?.full_name || selectedCategoryName)}
                  </span>
                  <div className="af-profile-id">
                    <strong>{user?.full_name || 'Your professional profile'}</strong>
                    <span>{selectedCategoryName || 'Professional'}</span>
                    <div className="af-profile-facts">
                      {state.qualification.trim() && <span>🎓 {state.qualification.trim()}</span>}
                      {state.experienceYears !== '' && <span>⏱ {state.experienceYears} years experience</span>}
                      {state.city.trim() && <span>📍 {state.city.trim()}</span>}
                    </div>
                  </div>
                  <button type="button" className="af-link" onClick={() => goTo('profile')}>
                    Edit
                  </button>
                </header>
                <section className="af-profile-about" aria-label="About">
                  <h2>About</h2>
                  {paragraphs(state.bio).map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </section>
                <section aria-label="Skills">
                  <h2>Services &amp; skills</h2>
                  <div className="af-chip-row af-chip-row-static">
                    {state.skills.map((s) => (
                      <span key={s} className="af-chip is-on">
                        {s}
                      </span>
                    ))}
                  </div>
                </section>
              </article>

              <label className="af-check">
                <input
                  type="checkbox"
                  checked={state.confirmed}
                  onChange={(e) => update({ confirmed: e.target.checked })}
                />
                <span>
                  I confirm these details are accurate and I agree to RightPro&apos;s{' '}
                  <a href="/user-agreement" target="_blank" rel="noopener noreferrer">User Agreement</a>,{' '}
                  <a href="/terms-and-conditions" target="_blank" rel="noopener noreferrer">Terms &amp; Conditions</a> and{' '}
                  <a href="/privacy-policy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.
                </span>
              </label>

              {!isAuthenticated && (
                <p className="af-note">
                  Next, create your free account (or log in). Your profile is saved and will be added right after.
                </p>
              )}

              <FlowError message={error} />
              <div className="af-actions">
                <button type="button" className="af-btn af-btn-ghost" onClick={() => goTo('profile')}>
                  ← Back
                </button>
                <button type="button" className="af-btn af-btn-gold" onClick={handleCreate}>
                  {isAuthenticated ? 'Save my profile →' : 'Create my account →'}
                </button>
              </div>
            </section>
          )}
        </main>

        <FlowAside title="Why join RightPro?" points={ASIDE_POINTS} />
      </div>
    </div>
  );
}
