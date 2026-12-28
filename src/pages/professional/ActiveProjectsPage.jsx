import { useState } from 'react';
import { Link } from 'react-router-dom';
import { assignmentsApi, disputesApi } from '../../lib/api';
import { EmptyState, StatusPill } from '../business/portalUi';
import ProfessionalLayout from './ProfessionalLayout';
import { ACTIVE_PROJECT, errorText, formatDate, formatINR, invalidate, useProData } from './proData';
import { ProjectStages } from './proUi';
import MyDisputes from '../portal/MyDisputes';

const TABS = [
  ['active', 'In progress'],
  ['completed', 'Completed'],
  ['all', 'All'],
];

function dueDate(a) {
  if (!a.started_at || !a.delivery_days) return null;
  const d = new Date(a.started_at);
  d.setDate(d.getDate() + Number(a.delivery_days));
  return d;
}

export default function ActiveProjectsPage() {
  const { assignments, loading, error, reload } = useProData(['assignments']);
  const [tab, setTab] = useState('active');
  const [busy, setBusy] = useState('');
  const [disputeKey, setDisputeKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState({ rating: 5, comment: '', subject: '', description: '' });

  const inTab = (a) =>
    tab === 'all' ? true : tab === 'active' ? ACTIVE_PROJECT.includes(a.status) : a.status === tab;
  const list = assignments.filter(inTab);
  const counts = {
    active: assignments.filter((a) => ACTIVE_PROJECT.includes(a.status)).length,
    completed: assignments.filter((a) => a.status === 'completed').length,
    all: assignments.length,
  };
  const inProgressValue = assignments
    .filter((a) => ACTIVE_PROJECT.includes(a.status))
    .reduce((s, a) => s + Number(a.agreed_amount || 0), 0);

  const refresh = async () => {
    invalidate('assignments');
    await reload();
  };

  const markDelivered = async (a) => {
    setBusy(a.id);
    setActionError('');
    setNotice('');
    try {
      await assignmentsApi.updateStatus(a.id, 'delivered');
      setNotice(`"${a.requirement_title}" is marked delivered. The client will review and close it.`);
      await refresh();
    } catch (err) {
      setActionError(errorText(err, 'Could not update the project.'));
    } finally {
      setBusy('');
    }
  };

  const openDialog = (type, assignment) => {
    setActionError('');
    setForm({ rating: 5, comment: '', subject: '', description: '' });
    setDialog({ type, assignment });
  };

  const submitDialog = async (e) => {
    e.preventDefault();
    const { type, assignment } = dialog;
    setBusy('dialog');
    setActionError('');
    try {
      if (type === 'review') {
        await assignmentsApi.review(assignment.id, {
          rating: Number(form.rating),
          ...(form.comment.trim() ? { comment: form.comment.trim() } : {}),
        });
        setNotice('Thanks! Your rating of the client has been saved.');
      } else {
        await disputesApi.create({
          assignment_id: assignment.id,
          requirement_id: assignment.requirement_id,
          subject: form.subject.trim(),
          description: form.description.trim(),
        });
        setNotice('Your issue has been raised. The RightPro team will reply under "My disputes" below, in your alerts and by email.');
        setDisputeKey((k) => k + 1);
      }
      setDialog(null);
      await refresh();
    } catch (err) {
      setActionError(errorText(err, 'Something went wrong. Please try again.'));
    } finally {
      setBusy('');
    }
  };

  return (
    <ProfessionalLayout>
      <section className="bp-hero">
        <div>
          <h1>Active projects</h1>
          <p>Work you were hired for, from start to client sign-off.</p>
        </div>
      </section>

      {error && <div className="rp-alert rp-alert-error">{error}</div>}
      {notice && <div className="rp-alert rp-alert-success">{notice}</div>}
      {actionError && !dialog && <div className="rp-alert rp-alert-error">{actionError}</div>}

      <section className="bp-stats bp-stats-3" aria-label="Project totals">
        <div className="bp-stat">
          <span className="bp-stat-label">In progress</span>
          <strong className="bp-stat-value">{loading ? '–' : counts.active}</strong>
          <span className="bp-stat-hint">{formatINR(inProgressValue)} in agreed fees</span>
        </div>
        <div className="bp-stat">
          <span className="bp-stat-label">Completed</span>
          <strong className="bp-stat-value">{loading ? '–' : counts.completed}</strong>
          <span className="bp-stat-hint">Signed off by clients</span>
        </div>
        <div className="bp-stat">
          <span className="bp-stat-label">Awaiting client sign-off</span>
          <strong className="bp-stat-value">
            {loading ? '–' : assignments.filter((a) => a.status === 'delivered').length}
          </strong>
          <span className="bp-stat-hint">Marked delivered by you</span>
        </div>
      </section>

      <section className="bp-panel">
        <div className="bp-toolbar">
          <div className="bp-tabs" role="tablist">
            {TABS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={tab === key ? 'is-active' : ''}
                onClick={() => setTab(key)}
              >
                {label} <span className="bp-count">{counts[key]}</span>
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="bp-skeleton-block" />
        ) : assignments.length === 0 ? (
          <EmptyState
            title="No projects yet"
            text="When a client accepts your bid, the project appears here so you can track it to completion."
            action={
              <Link to="/professional/opportunities" className="rp-btn-gold">
                Find opportunities
              </Link>
            }
          />
        ) : list.length === 0 ? (
          <p className="bp-muted pp-pad">Nothing in this view.</p>
        ) : (
          <div className="pp-projects">
            {list.map((a) => {
              const due = dueDate(a);
              const overdue = due && a.status === 'active' && due < new Date();
              return (
                <article key={a.id} className="pp-project">
                  <div className="pp-project-main">
                    <strong className="pp-project-title">{a.requirement_title}</strong>
                    <span className="bp-muted bp-small">
                      Client: {a.business_company || a.business_name} · {a.category_name || 'General'} ·{' '}
                      {a.city || 'Pan-India'}
                    </span>
                    <span className="bp-muted bp-small">
                      Started {formatDate(a.started_at)}
                      {due && ` · Due ${formatDate(due)}`}
                      {a.completed_at && ` · Completed ${formatDate(a.completed_at)}`}
                    </span>
                    {overdue && <span className="bp-pill bp-pill-red pp-fit">Past due date</span>}
                  </div>
                  <ProjectStages status={a.status} />
                  <div className="pp-project-side">
                    <span className="pp-project-fee">{formatINR(a.agreed_amount)}</span>
                    <StatusPill status={a.status} />
                    <div className="pp-project-actions">
                      {a.status === 'active' && (
                        <button
                          type="button"
                          className="rp-btn-gold bp-btn-sm"
                          onClick={() => markDelivered(a)}
                          disabled={busy === a.id}
                        >
                          {busy === a.id ? 'Updating…' : 'Mark as delivered'}
                        </button>
                      )}
                      {a.status === 'delivered' && (
                        <span className="bp-muted bp-small">Waiting for the client to confirm</span>
                      )}
                      {a.status === 'completed' && !a.reviewed_by_me && (
                        <button type="button" className="rp-btn-outline bp-btn-sm" onClick={() => openDialog('review', a)}>
                          Rate client
                        </button>
                      )}
                      {a.status !== 'cancelled' && (
                        <button type="button" className="bp-link" onClick={() => openDialog('dispute', a)}>
                          Raise an issue
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {dialog && (
        <div className="bp-drawer-backdrop bp-center" role="presentation" onClick={() => setDialog(null)}>
          <form
            className="bp-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={dialog.type === 'review' ? 'Rate client' : 'Raise an issue'}
            onClick={(e) => e.stopPropagation()}
            onSubmit={submitDialog}
          >
            <h2>
              {dialog.type === 'review'
                ? `Rate ${dialog.assignment.business_company || dialog.assignment.business_name}`
                : 'Raise an issue'}
            </h2>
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
                  <span>
                    Comment <small>(optional)</small>
                  </span>
                  <textarea
                    rows={4}
                    maxLength={1000}
                    value={form.comment}
                    placeholder="How clear was the brief, communication and payment?"
                    onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
                  />
                </label>
              </>
            ) : (
              <>
                <label className="bp-field">
                  <span>Subject</span>
                  <input
                    maxLength={180}
                    value={form.subject}
                    onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                    required
                    minLength={5}
                  />
                </label>
                <label className="bp-field">
                  <span>What went wrong?</span>
                  <textarea
                    rows={5}
                    maxLength={2000}
                    value={form.description}
                    placeholder="Describe the issue so our team can help resolve it."
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    required
                    minLength={10}
                  />
                </label>
              </>
            )}

            <div className="bp-dialog-actions">
              <button type="button" className="rp-btn-outline" onClick={() => setDialog(null)}>
                Cancel
              </button>
              <button type="submit" className="rp-btn-gold" disabled={busy === 'dialog'}>
                {busy === 'dialog' ? 'Saving…' : dialog.type === 'review' ? 'Submit rating' : 'Raise issue'}
              </button>
            </div>
          </form>
        </div>
      )}
      <MyDisputes refreshKey={disputeKey} />
    </ProfessionalLayout>
  );
}
