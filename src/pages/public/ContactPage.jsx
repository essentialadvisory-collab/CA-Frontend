import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { supportApi } from '../../lib/api';
import { Breadcrumbs } from './ContentPages';
import { useScrollTop } from './useScrollTop';
import './ContentPages.css';
import './AboutContact.css';

// Topics a visitor can raise (kept in step with CONTACT_CATEGORIES on the server).
const TOPICS = [
  { value: 'general', label: 'General enquiry' },
  { value: 'grievance', label: 'Grievance' },
  { value: 'refund', label: 'Refund request' },
  { value: 'payments_billing', label: 'Payments & billing' },
  { value: 'account', label: 'Account & login' },
  { value: 'technical', label: 'Technical problem' },
  { value: 'feedback', label: 'Feedback & suggestions' },
  { value: 'other', label: 'Something else' },
];
const TOPIC_VALUES = TOPICS.map((t) => t.value);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9][0-9\s-]{6,18}$/;

function validate(form) {
  const e = {};
  if (form.name.trim().length < 2) e.name = 'Please enter your name';
  if (!EMAIL_RE.test(form.email.trim())) e.email = 'Please enter a valid email address';
  if (form.phone.trim() && !PHONE_RE.test(form.phone.trim())) e.phone = 'Please enter a valid phone number';
  if (form.subject.trim().length < 5) e.subject = 'Subject must be at least 5 characters';
  if (form.message.trim().length < 10) e.message = 'Please describe your request in at least 10 characters';
  return e;
}

const COPY = {
  contact: {
    crumb: 'Contact Us',
    eyebrow: 'Contact Us',
    title: 'How can we help?',
    lead: 'Send us your question, feedback, grievance or refund request. Every request is registered as a support ticket and you get the ticket number by email straight away.',
  },
  grievance: {
    crumb: 'Grievance Redressal',
    eyebrow: 'Grievance Redressal',
    title: 'Raise a grievance',
    lead: 'If something has gone wrong with your account, a payment, a professional or the platform, tell us here. Each grievance is registered as a priority ticket and acknowledged by email with its ticket number.',
  },
};

function Field({ id, label, error, hint, optional, children }) {
  return (
    <div className={`ct-field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>
        {label}
        {optional && <span className="ct-optional"> (optional)</span>}
      </label>
      {children}
      {error ? (
        <p className="ct-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="ct-hint">{hint}</p>
      )}
    </div>
  );
}

export default function ContactPage({ variant = 'contact' }) {
  const copy = COPY[variant] || COPY.contact;
  useScrollTop(variant);
  const { user, isAuthenticated } = useAuth();
  const [params] = useSearchParams();
  const ref = (params.get('ref') || '').match(/^RP-\d{1,10}$/i)?.[0]?.toUpperCase();
  const topicParam = params.get('topic');
  const initialTopic = variant === 'grievance' ? 'grievance' : TOPIC_VALUES.includes(topicParam) ? topicParam : 'general';

  const blank = () => ({
    name: user?.full_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    category: initialTopic,
    subject: ref ? `Follow-up on ${ref}` : '',
    message: '',
    website: '',
  });
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ state: 'idle' });
  const member = isAuthenticated && (user?.role === 'business' || user?.role === 'professional');

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`ct-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    setStatus({ state: 'sending' });
    try {
      const res = await supportApi.contact({
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setStatus({ state: 'sent', ref: res.ticket?.ref, message: res.message, email: form.email.trim() });
    } catch (err) {
      const details = err.details && typeof err.details === 'object' ? err.details : {};
      const fieldErrors = Object.fromEntries(
        Object.entries(details)
          .filter(([, v]) => Array.isArray(v) && v.length)
          .map(([k, v]) => [k, v[0]])
      );
      setErrors(fieldErrors);
      setStatus({ state: 'error', message: err.message || 'Could not send your request. Please try again.' });
    }
  };

  const reset = () => {
    setForm(blank());
    setErrors({});
    setStatus({ state: 'idle' });
  };

  return (
    <main className="cp-page ct-page">
      <header className="cp-hero">
        <div className="cp-wrap">
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: copy.crumb }]} />
          <p className="ab-eyebrow">{copy.eyebrow}</p>
          <h1>{copy.title}</h1>
          <p className="cp-lead">{copy.lead}</p>
        </div>
      </header>

      <div className="cp-wrap cp-body ct-layout">
        <section className="ct-card" aria-labelledby="ct-form-title">
          {status.state === 'sent' ? (
            <div className="ct-success" role="status">
              <span className="ct-success-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M5 12.5L10 17.5L19 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <h2 id="ct-form-title">Your ticket has been raised</h2>
              {status.ref && <p className="ct-ref">{status.ref}</p>}
              <p>
                A confirmation has been sent to <strong>{status.email}</strong>. Our team will reply to that email
                address. Please quote {status.ref || 'your ticket number'} if you write to us again.
              </p>
              <button type="button" className="ct-secondary" onClick={reset}>
                Raise another request
              </button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <h2 id="ct-form-title">{variant === 'grievance' ? 'Grievance details' : 'Raise a ticket'}</h2>
              {member && (
                <p className="ct-note">
                  You are signed in. You can also raise this from{' '}
                  <Link to="/support">Help &amp; Support</Link> in your dashboard to follow the replies there.
                </p>
              )}
              {status.state === 'error' && (
                <div className="ct-alert" role="alert">
                  {status.message}
                </div>
              )}

              <div className="ct-row">
                <Field id="ct-name" label="Full name" error={errors.name}>
                  <input id="ct-name" value={form.name} onChange={set('name')} autoComplete="name" maxLength={120} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'ct-name-error' : undefined} />
                </Field>
                <Field id="ct-email" label="Email" error={errors.email} hint="We reply to this address.">
                  <input id="ct-email" type="email" value={form.email} onChange={set('email')} autoComplete="email" maxLength={255} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'ct-email-error' : undefined} />
                </Field>
              </div>

              <div className="ct-row">
                <Field id="ct-phone" label="Phone" optional error={errors.phone}>
                  <input id="ct-phone" type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" maxLength={20} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'ct-phone-error' : undefined} />
                </Field>
                <Field id="ct-category" label="Topic" error={errors.category}>
                  <select id="ct-category" value={form.category} onChange={set('category')}>
                    {TOPICS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <Field id="ct-subject" label="Subject" error={errors.subject}>
                <input id="ct-subject" value={form.subject} onChange={set('subject')} maxLength={160} aria-invalid={Boolean(errors.subject)} aria-describedby={errors.subject ? 'ct-subject-error' : undefined} />
              </Field>

              <Field
                id="ct-message"
                label="Message"
                error={errors.message}
                hint={form.category === 'refund' ? 'Include the payment date, amount and transaction or reference number.' : `${form.message.length}/5000`}
              >
                <textarea id="ct-message" rows={6} value={form.message} onChange={set('message')} maxLength={5000} aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? 'ct-message-error' : undefined} />
              </Field>

              {/* Honeypot: hidden from people, filled in by bots. */}
              <div className="ct-hp" aria-hidden="true">
                <label htmlFor="ct-website">Website</label>
                <input id="ct-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
              </div>

              <button type="submit" className="cp-cta-btn ct-submit" disabled={status.state === 'sending'}>
                {status.state === 'sending' ? 'Sending…' : variant === 'grievance' ? 'Submit grievance' : 'Submit ticket'}
                {status.state !== 'sending' && <span aria-hidden="true"> →</span>}
              </button>
              <p className="ct-fine">
                By submitting, you agree that we use these details to respond to your request, as described in our{' '}
                <Link to="/privacy-policy">Privacy Policy</Link>.
              </p>
            </form>
          )}
        </section>

        <aside className="ct-side" aria-label="How requests are handled">
          <h2>What happens next</h2>
          <ol className="ct-steps">
            <li>
              <strong>Ticket number by email</strong>
              <span>You receive a confirmation with your RP- ticket number right after you submit.</span>
            </li>
            <li>
              <strong>Reviewed by our team</strong>
              <span>Grievances are marked high priority and handled first.</span>
            </li>
            <li>
              <strong>Reply by email</strong>
              <span>Our response and any status update are sent to the email address you gave.</span>
            </li>
          </ol>

          {variant === 'grievance' ? (
            <div className="ct-side-box">
              <h3>What you can raise</h3>
              <p>
                Registration, verification, account access, payments, Credit Points, reviews, platform functionality or
                other platform-related matters. A concern about a professional&apos;s fees or deliverables may also need to
                be resolved between the business and the professional under their engagement terms; we will help
                facilitate it.
              </p>
            </div>
          ) : (
            <div className="ct-side-box">
              <h3>Looking for something else?</h3>
              <ul>
                <li>
                  <Link to="/grievance-redressal">Grievance Redressal</Link>
                </li>
                <li>
                  <Link to="/refund-policy">Refund &amp; Cancellation Policy</Link>
                </li>
                <li>
                  <a href="/#faqs">Frequently asked questions</a>
                </li>
              </ul>
            </div>
          )}
          <p className="ct-fine">
            Read our <Link to="/terms-and-conditions">Terms &amp; Conditions</Link>,{' '}
            <Link to="/privacy-policy">Privacy Policy</Link> and <Link to="/refund-policy">Refund Policy</Link>.
          </p>
        </aside>
      </div>
    </main>
  );
}
