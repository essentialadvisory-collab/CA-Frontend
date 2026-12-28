import { useState } from 'react';
import { Link } from 'react-router-dom';
import { assignmentsApi, disputesApi } from '../../lib/api';
import BusinessLayout from './BusinessLayout';
import { errorText, formatDate, formatINR, useBusinessData } from './businessData';
import { Avatar, EmptyState, StatusPill } from './portalUi';
import MyDisputes from '../portal/MyDisputes';

const STAGES = ['active', 'delivered', 'completed'];

function StageTrack({ status }) {
  if (['disputed', 'cancelled'].includes(status)) return null;
  const idx = STAGES.indexOf(status);
  return (
    <ol className="bp-stage">
      {['Hired', 'Delivered', 'Completed'].map((label, i) => (
        <li key={label} className={i <= idx ? 'is-done' : ''}>
          <span />
          {label}
        </li>
      ))}
    </ol>
  );
}

export default function EngagementsPage() {
  const { assignments, loading, error, reload } = useBusinessData({ requirements: false, proposals: false });
  const [busy, setBusy] = useState('');
  const [disputeKey, setDisputeKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [dialog, setDialog] = useState(null); // { type: 'review' | 'dispute', assignment }
  const [form, setForm] = useState({ rating: 5, comment: '', subject: '', description: '' });

  const totals = {
    active: assignments.filter((a) => ['active', 'delivered'].includes(a.status)).length,
    completed: assignments.filter((a) => a.status === 'completed').length,
    value: assignments.filter((a) => a.status !== 'cancelled').reduce((s, a) => s + Number(a.agreed_amount || 0), 0),
  };

  const flash = (msg) => {
    setNotice(msg);
    setActionError('');
  };

  const complete = async (a) => {
    setBusy(a.id);
    setActionError('');
    try {
      await assignmentsApi.updateStatus(a.id, 'completed');
      flash(`Marked “${a.requirement_title}” as completed. Please rate ${a.professional_name}.`);
      await reload();
      setForm({ rating: 5, comment: '', subject: '', description: '' });
      setDialog({ type: 'review', assignment: { ...a, status: 'completed' } });
    } catch (err) {
      setActionError(errorText(err, 'Unable to update this engagement.'));
    } finally {
      setBusy('');
    }
  };

  // Send delivered work back to the professional (the engagement becomes active again)
  const requestChanges = async (a) => {
    if (!window.confirm(`Send “${a.requirement_title}” back to ${a.professional_name} for changes?`)) return;
    setBusy(a.id);
    setActionError('');
    try {
      await assignmentsApi.updateStatus(a.id, 'active');
      flash(`We've let ${a.professional_name} know you need changes. Message them with the details.`);
      await reload();
    } catch (err) {
      setActionError(errorText(err, 'Unable to update this engagement.'));
    } finally {
      setBusy('');
    }
  };

  const openDialog = (type, assignment) => {
    setForm({
      rating: 5,
      comment: '',
      subject: type === 'dispute' ? `Issue with “${assignment.requirement_title}”`.slice(0, 180) : '',
      description: '',
    });
    setDialog({ type, assignment });
  };

  const submitDialog = async (e) => {
    e.preventDefault();
    const a = dialog.assignment;
    setBusy('dialog');
    setActionError('');
    try {
      if (dialog.type === 'review') {
        await assignmentsApi.review(a.id, {
          rating: Number(form.rating),
          ...(form.comment.trim() ? { comment: form.comment.trim() } : {}),
        });
        flash(`Thanks! Your ${form.rating}-star review for ${a.professional_name} is saved.`);
      } else {
        if (form.description.trim().length < 10) {
          setActionError('Please describe the issue (at least 10 characters).');
          setBusy('');
          return;
        }
        await disputesApi.create({
          assignment_id: a.id,
          requirement_id: a.requirement_id,
          subject: form.subject.trim(),
          description: form.description.trim(),
        });
        flash('Your dispute is raised. The RightPro team will reply under "My disputes" below, in your alerts and by email.');
        setDisputeKey((k) => k + 1);
      }
      setDialog(null);
      await reload();
    } catch (err) {
      setActionError(errorText(err, 'Something went wrong. Please try again.'));
    } finally {
      setBusy('');
    }
  };

  return (
    <BusinessLayout>
      <section className="bp-hero">
        <div>
          <h1>Hired Professionals</h1>
          <p>Every accepted proposal becomes an engagement. Track delivery, close the work and rate the professional.</p>
        </div>
      </section>

      {(error || actionError) && !dialog && <div className="rp-alert rp-alert-error">{error || actionError}</div>}
      {notice && <div className="rp-alert rp-alert-success">{notice}</div>}

      <section className="bp-stats bp-stats-3">
        <div className="bp-stat">
          <span className="bp-stat-label">Ongoing engagements</span>
          <strong className="bp-stat-value">{loading ? '–' : totals.active}</strong>
        </div>
        <div className="bp-stat">
          <span className="bp-stat-label">Completed</span>
          <strong className="bp-stat-value">{loading ? '–' : totals.completed}</strong>
        </div>
        <div className="bp-stat">
          <span className="bp-stat-label">Total engagement value</span>
          <strong className="bp-stat-value">{loading ? '–' : formatINR(totals.value)}</strong>
        </div>
      </section>

      <section className="bp-panel">
        {loading ? (
          <div className="bp-skeleton-block" />
        ) : assignments.length === 0 ? (
          <EmptyState
            title="No one hired yet"
            text="When you accept a proposal, the professional and the agreed amount show up here so you can track the work to completion."
            action={
              <Link to="/business/proposals" className="rp-btn-gold">
                Review proposals
              </Link>
            }
          />
        ) : (
          <div className="bp-engagements">
            {assignments.map((a) => (
              <article key={a.id} className="bp-engagement">
                <div className="bp-proposal-who">
                  <Avatar user={{ full_name: a.professional_name }} size={44} />
                  <div>
                    <strong>{a.professional_name}</strong>
                    <span className="bp-muted">{a.requirement_title}</span>
                    <span className="bp-muted">
                      Hired {formatDate(a.started_at)}
                      {a.completed_at ? ` · Completed ${formatDate(a.completed_at)}` : ''}
                    </span>
                  </div>
                </div>
                <StageTrack status={a.status} />
                <div className="bp-proposal-side">
                  <strong className="bp-quote">{formatINR(a.agreed_amount)}</strong>
                  <StatusPill status={a.status} />
                  <div className="bp-engagement-actions">
                    {['active', 'delivered'].includes(a.status) && (
                      <button type="button" className="rp-btn-gold bp-btn-sm" onClick={() => complete(a)} disabled={busy === a.id}>
                        {busy === a.id ? 'Saving…' : 'Mark completed'}
                      </button>
                    )}
                    {a.status === 'delivered' && (
                      <button type="button" className="rp-btn-outline bp-btn-sm" onClick={() => requestChanges(a)} disabled={busy === a.id}>
                        Request changes
                      </button>
                    )}
                    {a.status === 'completed' && (
                      <button type="button" className="rp-btn-navy bp-btn-sm" onClick={() => openDialog('review', a)}>
                        Rate professional
                      </button>
                    )}
                    {!['cancelled', 'disputed'].includes(a.status) && (
                      <button type="button" className="rp-btn-outline bp-btn-sm" onClick={() => openDialog('dispute', a)}>
                        Raise an issue
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {dialog && (
        <div className="bp-drawer-backdrop bp-center" role="presentation" onClick={() => setDialog(null)}>
          <form
            className="bp-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={dialog.type === 'review' ? 'Rate professional' : 'Raise an issue'}
            onClick={(e) => e.stopPropagation()}
            onSubmit={submitDialog}
          >
            <h2>{dialog.type === 'review' ? `Rate ${dialog.assignment.professional_name}` : 'Raise an issue'}</h2>
            <p className="bp-muted">{dialog.assignment.requirement_title}</p>
            {actionError && <div className="rp-alert rp-alert-error">{actionError}</div>}

            {dialog.type === 'review' ? (
              <>
                <div className="bp-stars" role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={Number(form.rating) === n}
                      aria-label={`${n} star${n === 1 ? '' : 's'}`}
                      className={n <= form.rating ? 'is-on' : ''}
                      onClick={() => setForm((f) => ({ ...f, rating: n }))}
                    >
                      ★
                    </button>
                  ))}
                </div>
                <label className="bp-field">
                  Comment <small>(optional)</small>
                  <textarea
                    rows={4}
                    maxLength={1000}
                    value={form.comment}
                    placeholder="How was the quality, communication and timeliness?"
                    onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
                  />
                </label>
              </>
            ) : (
              <>
                <label className="bp-field">
                  Subject
                  <input
                    maxLength={180}
                    value={form.subject}
                    onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                    required
                    minLength={5}
                  />
                </label>
                <label className="bp-field">
                  What went wrong?
                  <textarea
                    rows={5}
                    maxLength={2000}
                    value={form.description}
                    placeholder="Describe the issue so our team can help resolve it."
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    required
                  />
                </label>
              </>
            )}

            <div className="bp-dialog-actions">
              <button type="button" className="rp-btn-outline" onClick={() => setDialog(null)}>
                Cancel
              </button>
              <button type="submit" className="rp-btn-gold" disabled={busy === 'dialog'}>
                {busy === 'dialog' ? 'Saving…' : dialog.type === 'review' ? 'Submit review' : 'Raise issue'}
              </button>
            </div>
          </form>
        </div>
      )}
      <MyDisputes refreshKey={disputeKey} />
    </BusinessLayout>
  );
}
