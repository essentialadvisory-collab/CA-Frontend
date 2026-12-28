import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { aiApi, ApiClientError, getStoredToken, requirementsApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import {
  AiThinking,
  DocumentUpload,
  FlowAside,
  FlowError,
  FlowProgress,
  QuestionCard,
  SkillChips,
} from './flowShared';
import {
  answerText,
  clearFlow,
  loadFlow,
  onCtrlEnter,
  resolveCategoryId,
  saveFlow,
  useCategories,
} from './flowUtils';
import './AiFlow.css';

const FLOW_KEY = 'rightpro_flow_requirement';
const RETURN_PATH = '/post-requirement';

const STEPS = [
  { id: 'describe', label: 'Describe' },
  { id: 'questions', label: 'Quick questions' },
  { id: 'brief', label: 'Your brief' },
  { id: 'skills', label: 'Skills' },
  { id: 'budget', label: 'Budget & timeline' },
  { id: 'review', label: 'Review & post' },
];

const EXAMPLES = [
  'Reply to a GST notice for my private limited company',
  'Register a new private limited company in Bengaluru',
  'Statutory audit for FY 2025-26 for our LLP',
  'Draft a shareholders’ agreement for our startup',
];

const ENGAGEMENTS = [
  {
    value: 'One-time Project',
    title: 'One-time project',
    text: 'A defined piece of work, like a filing, registration, audit or notice reply.',
  },
  {
    value: 'Monthly Retainer',
    title: 'Ongoing / monthly retainer',
    text: 'Regular compliance, bookkeeping or advisory every month.',
  },
];

const BUDGETS = [
  { label: 'Under ₹10,000', min: 0, max: 10000 },
  { label: '₹10,000 – ₹25,000', min: 10000, max: 25000 },
  { label: '₹25,000 – ₹50,000', min: 25000, max: 50000 },
  { label: '₹50,000 – ₹1,00,000', min: 50000, max: 100000 },
  { label: '₹1,00,000 – ₹2,50,000', min: 100000, max: 250000 },
  { label: 'Above ₹2,50,000', min: 250000 },
  { label: 'Not sure — let professionals quote' },
];

const URGENCY = [
  { value: 'normal', title: 'Flexible', text: 'No hard deadline' },
  { value: 'urgent', title: 'Urgent', text: 'Within a week' },
  { value: 'critical', title: 'Critical', text: 'Statutory deadline in days' },
];

const WORK_MODES = ['Online', 'On-site', 'Hybrid'];

const ASIDE_POINTS = [
  { title: 'Free to post', text: 'Describe your need and receive proposals at no cost.' },
  { title: 'Experienced professionals', text: 'CAs, CSs, CMAs, lawyers and consultants, KYC-verified.' },
  { title: 'Compare, then choose', text: 'Review profiles, ratings and quotes before you hire.' },
  { title: 'Your draft is saved', text: 'Sign up only when you post. Nothing is lost.' },
];

function freshState(description = '') {
  return {
    step: 'describe',
    description,
    items: [],
    itemsFor: '',
    answers: [],
    qIndex: 0,
    title: '',
    draft: '',
    draftFor: '',
    suggestedSlug: '',
    categoryId: '',
    skillOptions: [],
    skills: [],
    projectType: 'One-time Project',
    budget: '',
    urgency: 'normal',
    workMode: 'Online',
    city: '',
    documentPath: '',
    documentName: '',
    confirmed: false,
    submitAfterAuth: false,
  };
}

export default function PostRequirementFlow() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated, switchRole } = useAuth();
  const categories = useCategories();

  const prefill = (searchParams.get('q') || searchParams.get('service') || '').trim().slice(0, 2000);
  const [restored, setRestored] = useState(() => {
    const saved = loadFlow(FLOW_KEY);
    return !prefill && Boolean(saved?.description) && !saved.submitAfterAuth && saved.step !== 'describe';
  });
  // Back from sign-up/login with a saved draft: land on review so they can attach documents, then post.
  const [welcomeBack, setWelcomeBack] = useState(() => {
    const saved = loadFlow(FLOW_KEY);
    return !prefill && Boolean(saved?.submitAfterAuth && getStoredToken());
  });
  const [state, setState] = useState(() => {
    const saved = loadFlow(FLOW_KEY);
    if (prefill) return freshState(prefill);
    if (saved?.description) {
      const returning = Boolean(saved.submitAfterAuth && getStoredToken());
      return { ...freshState(), ...saved, ...(returning ? { step: 'review' } : {}), submitAfterAuth: false };
    }
    return freshState();
  });
  const [busy, setBusy] = useState(''); // '', 'questions', 'draft', 'saving_draft', 'posting'
  const [error, setError] = useState('');
  const [draftNotice, setDraftNotice] = useState('');
  const [done, setDone] = useState(null);

  useEffect(() => {
    if (!done) saveFlow(FLOW_KEY, state);
  }, [state, done]);

  // Map the AI's category slug to a category id once categories load.

  const categoryId = resolveCategoryId(state, categories);

  const update = (patch) => {
    setState((s) => ({ ...s, ...patch }));
    setError('');
    setDraftNotice('');
  };
  const goTo = (step) => update({ step });

  /* ---------- Step 1: describe → AI questions ---------- */
  const submitDescription = async () => {
    const description = state.description.trim();
    if (description.length < 15) {
      setError('Please add a little more detail (at least 15 characters).');
      return;
    }
    if (state.itemsFor === description && state.items.length) {
      goTo('questions');
      return;
    }
    setBusy('questions');
    setError('');
    try {
      const res = await aiApi.requirementQuestions(description);
      const items = (res.items || []).filter((i) => i.options?.length);
      if (items.length === 0) {
        // No usable questions: go straight to drafting.
        update({ items: [], itemsFor: description, answers: [], qIndex: 0 });
        await generateBrief({ ...state, description, items: [], answers: [] });
        return;
      }
      update({
        items,
        itemsFor: description,
        answers: items.map(() => ({ choice: '', other: '' })),
        qIndex: 0,
        step: 'questions',
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not reach RightPro AI. Please try again.');
    } finally {
      setBusy('');
    }
  };

  /* ---------- Step 2: answers → AI brief ---------- */
  const generateBrief = async (snapshot, { force = false } = {}) => {
    const qa = snapshot.items
      .map((item, i) => ({ question: item.question, answer: answerText(snapshot.answers[i]) }))
      .filter((x) => x.answer);
    const key = JSON.stringify([snapshot.description.trim(), qa]);
    if (!force && snapshot.draftFor === key && snapshot.draft) {
      goTo('brief');
      return;
    }
    setBusy('draft');
    setError('');
    try {
      const res = await aiApi.generateRequirement({ text: snapshot.description.trim(), qa });
      const aiSkills = (res.suggestedSkills || []).slice(0, 10);
      setState((s) => ({
        ...s,
        step: 'brief',
        title: (res.title || s.description).slice(0, 200),
        draft: (res.draft || s.description).slice(0, 3000),
        draftFor: key,
        suggestedSlug: res.suggestedCategorySlug || '',
        categoryId: '',
        skillOptions: aiSkills,
        skills: aiSkills,
      }));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not write your brief. Please try again.');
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
      answers[state.qIndex] = { choice: '', other: '' };
    }
    if (state.qIndex < state.items.length - 1) {
      update({ answers, qIndex: state.qIndex + 1 });
    } else {
      const snapshot = { ...state, answers };
      update({ answers });
      generateBrief(snapshot);
    }
  };

  const prevQuestion = () => {
    if (state.qIndex > 0) update({ qIndex: state.qIndex - 1 });
    else goTo('describe');
  };

  /* ---------- Steps 3–5 validation ---------- */
  const submitBrief = () => {
    if (state.title.trim().length < 5) return setError('Please give your requirement a title (at least 5 characters).');
    if (state.draft.trim().length < 10) return setError('Please describe the work (at least 10 characters).');
    goTo('skills');
  };

  const submitSkills = () => {
    if (!categoryId) return setError('Please choose the type of professional you need.');
    if (state.skills.length === 0) return setError('Please select at least one skill.');
    goTo('budget');
  };

  const submitBudget = () => {
    if (!state.budget) return setError('Please choose a budget range (or let professionals quote).');
    if (state.city.trim() && state.city.trim().length < 2) return setError('Please enter a valid city.');
    goTo('review');
  };

  /* ---------- Step 6: post (sign up first if needed) ---------- */
  const postRequirement = useCallback(
    async (snapshot) => {
      setBusy('posting');
      setError('');
      try {
        if (user?.role === 'admin') {
          throw new ApiClientError('Admin accounts cannot post requirements. Please use a business account.', 403);
        }
        if (user?.role !== 'business') await switchRole('business');

        const budget = BUDGETS.find((b) => b.label === snapshot.budget) || {};
        const payload = {
          category_id: Number(resolveCategoryId(snapshot, categories)),
          title: snapshot.title.trim().slice(0, 200),
          description: snapshot.draft.trim().slice(0, 3000),
          urgency: snapshot.urgency,
          suggested_skills: snapshot.skills,
          project_type: snapshot.projectType,
          work_mode: snapshot.workMode,
          ...(snapshot.city.trim() ? { city: snapshot.city.trim() } : {}),
          ...(snapshot.documentPath ? { document_path: snapshot.documentPath } : {}),
          ...(budget.min !== undefined ? { budget_min: budget.min } : {}),
          ...(budget.max !== undefined ? { budget_max: budget.max } : {}),
        };

        const res = await requirementsApi.createRequirement(payload);
        clearFlow(FLOW_KEY);
        setWelcomeBack(false);
        setDone({ title: res.requirement?.title || payload.title, matchedCount: res.matchedCount ?? 0 });
      } catch (err) {
        setState((s) => ({ ...s, step: 'review' }));
        setError(
          err instanceof ApiClientError ? err.message : 'Failed to post your requirement. Please try again.'
        );
      } finally {
        setBusy('');
      }
    },
    [user, switchRole, categories]
  );

  const handleSaveDraft = async () => {
    setError('');
    setDraftNotice('');
    saveFlow(FLOW_KEY, state);
    if (!isAuthenticated || user?.role === 'admin') {
      setDraftNotice('Draft saved in your browser. Come back anytime or sign up to post.');
      return;
    }
    const catId = Number(resolveCategoryId(state, categories) || categories[0]?.id || 0);
    const title = (state.title || state.description || '').trim().slice(0, 200);
    const description = (state.draft || state.description || '').trim().slice(0, 3000);
    if (!catId || title.length < 5 || description.length < 10) {
      setDraftNotice('Draft saved in your browser. Add a few more words to save it to your account.');
      return;
    }
    setBusy('saving_draft');
    try {
      if (user?.role !== 'business') await switchRole('business');
      const budget = BUDGETS.find((b) => b.label === state.budget) || {};
      await requirementsApi.createRequirement({
        category_id: catId,
        title,
        description,
        urgency: state.urgency || 'normal',
        suggested_skills: state.skills || [],
        project_type: state.projectType,
        work_mode: state.workMode,
        ...(state.city.trim() ? { city: state.city.trim() } : {}),
        ...(state.documentPath ? { document_path: state.documentPath } : {}),
        ...(budget.min !== undefined ? { budget_min: budget.min } : {}),
        ...(budget.max !== undefined ? { budget_max: budget.max } : {}),
        save_as_draft: true,
      });
      setDraftNotice('Saved as draft! Find and publish it anytime under My Requirements → Drafts.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Saved locally, but could not sync draft to server.');
    } finally {
      setBusy('');
    }
  };

  const handlePost = () => {
    if (!state.confirmed) {
      setError('Please confirm the details and accept the User Agreement, Terms & Conditions and Privacy Policy.');
      return;
    }
    if (!isAuthenticated) {
      const snapshot = { ...state, submitAfterAuth: true };
      saveFlow(FLOW_KEY, snapshot);
      navigate(`/login/business?mode=register&next=${encodeURIComponent(RETURN_PATH)}`);
      return;
    }
    postRequirement(state);
  };

  const startOver = () => {
    clearFlow(FLOW_KEY);
    setState(freshState());
    setRestored(false);
    setWelcomeBack(false);
    setError('');
  };

  /* ---------- Render ---------- */
  const stepIndex = STEPS.findIndex((s) => s.id === state.step);
  const selectedCategory = categories.find((c) => String(c.id) === categoryId);

  if (done) {
    return (
      <div className="af-page">
        <div className="af-done">
          <div className="af-done-icon" aria-hidden="true">
            ✓
          </div>
          <h1>Your requirement is live!</h1>
          <p>
            &ldquo;{done.title}&rdquo; has been posted.{' '}
            {done.matchedCount > 0 ? (
              <>
                <strong>{done.matchedCount}</strong> experienced professional
                {done.matchedCount === 1 ? ' was' : 's were'} matched and notified.
              </>
            ) : (
              'We are matching experienced professionals now.'
            )}{' '}
            You&apos;ll be notified as proposals arrive.
          </p>
          <div className="af-done-actions">
            <Link to="/business/dashboard" className="af-btn af-btn-gold">
              View my requirements →
            </Link>
            <button
              type="button"
              className="af-btn af-btn-ghost"
              onClick={() => {
                setDone(null);
                startOver();
              }}
            >
              Post another requirement
            </button>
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

          {welcomeBack && isAuthenticated && state.step === 'review' && !busy && (
            <div className="af-notice af-notice-welcome" role="status">
              <strong>Welcome to RightPro, {user?.full_name?.split(' ')[0] || 'there'}!</strong> Your requirement is
              saved. Attach a supporting document if you have one, then post it.
            </div>
          )}

          {restored && state.step !== 'describe' && (
            <div className="af-notice">
              We restored your previous draft.{' '}
              <button type="button" className="af-link" onClick={startOver}>
                Start over
              </button>
            </div>
          )}

          {busy === 'questions' && <AiThinking text="Reading your requirement and preparing 3 quick questions…" />}
          {busy === 'draft' && <AiThinking text="Writing a clear brief and picking the right skills…" />}
          {busy === 'posting' && <AiThinking text="Posting your requirement and matching professionals…" />}

          {!busy && state.step === 'describe' && (
            <section>
              <h1 className="af-title">Tell us what you need done.</h1>
              <p className="af-sub">
                Describe it in your own words. RightPro AI will ask a few quick questions and write the perfect brief.
                The more detail, the better.
              </p>
              <textarea
                className="af-textarea"
                autoFocus
                value={state.description}
                maxLength={2000}
                placeholder="e.g. We received a GST notice for FY 2024-25 and need a CA to review it and file a reply before the deadline."
                onChange={(e) => update({ description: e.target.value })}
                onKeyDown={onCtrlEnter(submitDescription)}
              />
              <div className="af-textarea-meta">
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
              <h1 className="af-title">Let&apos;s add some details</h1>
              <p className="af-sub">Answer three quick questions and we&apos;ll craft your project brief.</p>
              <blockquote className="af-quote">{state.description}</blockquote>
              <QuestionCard
                item={state.items[state.qIndex]}
                index={state.qIndex}
                total={state.items.length}
                answer={state.answers[state.qIndex] || { choice: '', other: '' }}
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
                    {state.qIndex < state.items.length - 1 ? 'Next →' : 'Write my brief →'}
                  </button>
                </div>
              </div>
            </section>
          )}

          {!busy && state.step === 'brief' && (
            <section>
              <h1 className="af-title">Here&apos;s your requirement!</h1>
              <p className="af-sub">
                RightPro AI wrote a title and description from your answers. Feel free to personalise it.
              </p>
              <label className="af-label" htmlFor="af-title">
                Requirement title
              </label>
              <input
                id="af-title"
                className="af-input"
                value={state.title}
                maxLength={200}
                onChange={(e) => update({ title: e.target.value })}
              />
              <label className="af-label" htmlFor="af-draft">
                Description
              </label>
              <textarea
                id="af-draft"
                className="af-textarea af-textarea-md"
                value={state.draft}
                maxLength={3000}
                onChange={(e) => update({ draft: e.target.value })}
                onKeyDown={onCtrlEnter(submitBrief)}
              />
              <div className="af-textarea-meta">
                <button type="button" className="af-link" onClick={() => generateBrief(state, { force: true })}>
                  ↻ Rewrite with AI
                </button>
                <span>{state.draft.length}/3000</span>
              </div>
              <FlowError message={error} />
              {draftNotice && <div className="rp-alert rp-alert-success" style={{ marginTop: '10px' }}><span>{draftNotice}</span></div>}
              <div className="af-actions">
                <button type="button" className="af-btn af-btn-ghost" onClick={() => goTo(state.items.length ? 'questions' : 'describe')}>
                  ← Back
                </button>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button type="button" className="af-btn af-btn-ghost" onClick={handleSaveDraft} disabled={Boolean(busy)}>
                    Save as Draft
                  </button>
                  <button type="button" className="af-btn af-btn-gold" onClick={submitBrief}>
                    Next →
                  </button>
                </div>
              </div>
            </section>
          )}

          {!busy && state.step === 'skills' && (
            <section>
              <h1 className="af-title">Who do you need, and with which skills?</h1>
              <p className="af-sub">
                We&apos;ve detected these from your brief. Adjust them so we match the right professionals.
              </p>
              <label className="af-label" htmlFor="af-category">
                Type of professional
              </label>
              <select
                id="af-category"
                className="af-input"
                value={categoryId}
                onChange={(e) => update({ categoryId: e.target.value })}
              >
                <option value="">Select a category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <span className="af-label">Skills required</span>
              <SkillChips
                options={state.skillOptions}
                selected={state.skills}
                onChange={(skills) => update({ skills })}
              />
              <FlowError message={error} />
              {draftNotice && <div className="rp-alert rp-alert-success" style={{ marginTop: '10px' }}><span>{draftNotice}</span></div>}
              <div className="af-actions">
                <button type="button" className="af-btn af-btn-ghost" onClick={() => goTo('brief')}>
                  ← Back
                </button>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button type="button" className="af-btn af-btn-ghost" onClick={handleSaveDraft} disabled={Boolean(busy)}>
                    Save as Draft
                  </button>
                  <button type="button" className="af-btn af-btn-gold" onClick={submitSkills}>
                    Next →
                  </button>
                </div>
              </div>
            </section>
          )}

          {!busy && state.step === 'budget' && (
            <section>
              <h1 className="af-title">How would you like to get it done?</h1>
              <div className="af-card-grid af-grid-2" role="radiogroup" aria-label="Engagement type">
                {ENGAGEMENTS.map((e) => (
                  <button
                    key={e.value}
                    type="button"
                    role="radio"
                    aria-checked={state.projectType === e.value}
                    className={`af-select-card ${state.projectType === e.value ? 'is-selected' : ''}`}
                    onClick={() => update({ projectType: e.value })}
                  >
                    <strong>{e.title}</strong>
                    <span>{e.text}</span>
                  </button>
                ))}
              </div>

              <span className="af-label">
                What is your estimated budget{state.projectType === 'Monthly Retainer' ? ' per month' : ''}?
              </span>
              <div className="af-card-grid af-grid-3" role="radiogroup" aria-label="Budget">
                {BUDGETS.map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    role="radio"
                    aria-checked={state.budget === b.label}
                    className={`af-select-card af-select-sm ${state.budget === b.label ? 'is-selected' : ''}`}
                    onClick={() => update({ budget: b.label })}
                  >
                    <strong>{b.label}</strong>
                  </button>
                ))}
              </div>

              <span className="af-label">How soon do you need it?</span>
              <div className="af-card-grid af-grid-3" role="radiogroup" aria-label="Urgency">
                {URGENCY.map((u) => (
                  <button
                    key={u.value}
                    type="button"
                    role="radio"
                    aria-checked={state.urgency === u.value}
                    className={`af-select-card af-select-sm ${state.urgency === u.value ? 'is-selected' : ''}`}
                    onClick={() => update({ urgency: u.value })}
                  >
                    <strong>{u.title}</strong>
                    <span>{u.text}</span>
                  </button>
                ))}
              </div>

              <div className="af-row">
                <div>
                  <span className="af-label">Work mode</span>
                  <div className="af-segment" role="radiogroup" aria-label="Work mode">
                    {WORK_MODES.map((m) => (
                      <button
                        key={m}
                        type="button"
                        role="radio"
                        aria-checked={state.workMode === m}
                        className={state.workMode === m ? 'is-on' : ''}
                        onClick={() => update({ workMode: m })}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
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
                    placeholder="e.g. Mumbai"
                    onChange={(e) => update({ city: e.target.value })}
                  />
                </div>
              </div>

              <FlowError message={error} />
              {draftNotice && <div className="rp-alert rp-alert-success" style={{ marginTop: '10px' }}><span>{draftNotice}</span></div>}
              <div className="af-actions">
                <button type="button" className="af-btn af-btn-ghost" onClick={() => goTo('skills')}>
                  ← Back
                </button>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button type="button" className="af-btn af-btn-ghost" onClick={handleSaveDraft} disabled={Boolean(busy)}>
                    Save as Draft
                  </button>
                  <button type="button" className="af-btn af-btn-gold" onClick={submitBudget}>
                    Review →
                  </button>
                </div>
              </div>
            </section>
          )}

          {!busy && state.step === 'review' && (
            <section>
              <h1 className="af-title">Review and post your requirement</h1>
              <p className="af-sub">Check everything looks right. You can edit any section.</p>

              <div className="af-review">
                <ReviewRow label="Title" onEdit={() => goTo('brief')}>
                  {state.title}
                </ReviewRow>
                <ReviewRow label="Description" onEdit={() => goTo('brief')}>
                  <span className="af-pre">{state.draft}</span>
                </ReviewRow>
                <ReviewRow label="Professional & skills" onEdit={() => goTo('skills')}>
                  <strong>{selectedCategory?.name || '—'}</strong>
                  <div className="af-chip-row af-chip-row-static">
                    {state.skills.map((s) => (
                      <span key={s} className="af-chip is-on">
                        {s}
                      </span>
                    ))}
                  </div>
                </ReviewRow>
                <ReviewRow label="Budget & timeline" onEdit={() => goTo('budget')}>
                  {state.projectType} · {state.budget} · {URGENCY.find((u) => u.value === state.urgency)?.title} ·{' '}
                  {state.workMode}
                  {state.city.trim() ? ` · ${state.city.trim()}` : ''}
                </ReviewRow>
              </div>

              <span className="af-label">
                Supporting document <small>(optional)</small>
              </span>
              {isAuthenticated ? (
                <DocumentUpload
                  fileName={state.documentName}
                  onUploaded={({ path, name }) => update({ documentPath: path, documentName: name })}
                  onRemove={() => update({ documentPath: '', documentName: '' })}
                />
              ) : (
                <p className="af-upload-locked">
                  📎 Have a notice, previous filing or other document? You can attach it right after creating your
                  account, before your requirement is posted.
                </p>
              )}

              <label className="af-check">
                <input
                  type="checkbox"
                  checked={state.confirmed}
                  onChange={(e) => update({ confirmed: e.target.checked })}
                />
                <span>
                  I confirm these details are correct and I agree to RightPro&apos;s{' '}
                  <a href="/user-agreement" target="_blank" rel="noopener noreferrer">User Agreement</a>,{' '}
                  <a href="/terms-and-conditions" target="_blank" rel="noopener noreferrer">Terms &amp; Conditions</a> and{' '}
                  <a href="/privacy-policy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.
                </span>
              </label>

              {!isAuthenticated && (
                <p className="af-note">
                  Next, create your free RightPro account (or log in). Your requirement is saved, and you&apos;ll come
                  straight back here to attach documents and post it.
                </p>
              )}

              <FlowError message={error} />
              {draftNotice && <div className="rp-alert rp-alert-success" style={{ marginTop: '10px' }}><span>{draftNotice}</span></div>}
              <div className="af-actions">
                <button type="button" className="af-btn af-btn-ghost" onClick={() => goTo('budget')}>
                  ← Back
                </button>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button type="button" className="af-btn af-btn-ghost" onClick={handleSaveDraft} disabled={Boolean(busy)}>
                    Save as Draft
                  </button>
                  <button type="button" className="af-btn af-btn-gold" onClick={handlePost}>
                    {isAuthenticated ? 'Post my requirement →' : 'Sign up to post — it’s free →'}
                  </button>
                </div>
              </div>
            </section>
          )}
        </main>

        <FlowAside title="Why post on RightPro?" points={ASIDE_POINTS} />
      </div>
    </div>
  );
}

function ReviewRow({ label, onEdit, children }) {
  return (
    <div className="af-review-row">
      <div className="af-review-head">
        <span>{label}</span>
        <button type="button" className="af-link" onClick={onEdit}>
          Edit
        </button>
      </div>
      <div className="af-review-body">{children}</div>
    </div>
  );
}
