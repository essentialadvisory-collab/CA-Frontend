import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { proposalsApi } from '../../lib/api';
import { errorText, timeAgo } from '../business/businessData';
import { NavIcon, StatusPill } from '../business/portalUi';
import ProposalChatModal from './ProposalChatModal';
import './MessagesInbox.css';

const REFRESH_MS = 20000;

/**
 * Every chat thread for the signed-in user, newest first. `mode` is "professional" or "business";
 * it only changes the wording and the empty-state link (the API returns the right threads by role).
 */
export default function MessagesInbox({ mode }) {
  const [threads, setThreads] = useState([]);
  const [retentionDays, setRetentionDays] = useState(7);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const load = useCallback(
    ({ quiet = false } = {}) =>
      proposalsApi
        .conversations()
        .then((res) => {
          setThreads(res.conversations || []);
          if (res.retention_days) setRetentionDays(res.retention_days);
          setError('');
        })
        .catch((err) => {
          if (!quiet) setError(errorText(err, 'Could not load your messages.'));
        })
        .finally(() => setLoading(false)),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  // Links from notifications and emails open a thread directly: /…/messages?chat=<proposalId>
  const chatParam = searchParams.get('chat');
  const activeChat =
    open || (chatParam && !loading ? threads.find((t) => t.id === chatParam) || { id: chatParam } : null);

  const chatOpen = Boolean(activeChat);

  // Keep the list fresh while the page is visible.
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === 'visible' && !chatOpen) load({ quiet: true });
    };
    const id = setInterval(tick, REFRESH_MS);
    return () => clearInterval(id);
  }, [load, chatOpen]);

  const closeChat = () => {
    setOpen(null);
    if (chatParam) {
      const next = new URLSearchParams(searchParams);
      next.delete('chat');
      setSearchParams(next, { replace: true });
    }
    load({ quiet: true });
  };

  const isPro = mode === 'professional';
  const startLink = isPro ? '/professional/bids' : '/business/proposals';

  return (
    <>
      <section className="bp-hero">
        <div>
          <h1>Messages</h1>
          <p>
            {isPro
              ? 'Your conversations with businesses about your bids.'
              : 'Your conversations with professionals who bid on your requirements.'}
          </p>
        </div>
      </section>

      <section className="bp-panel mi-panel" aria-busy={loading}>
        <p className="mi-retention" role="note">
          Messages are deleted automatically after {retentionDays} days. Keep anything important — agreed scope,
          fees or documents — in your proposal or engagement.
        </p>

        {error && <div className="rp-alert rp-alert-error">{error}</div>}

        {loading ? (
          <ul className="mi-list" aria-label="Loading conversations">
            {[0, 1, 2].map((i) => (
              <li key={i} className="mi-skeleton" />
            ))}
          </ul>
        ) : threads.length === 0 ? (
          <div className="mi-empty">
            <span className="mi-empty-icon" aria-hidden="true">
              <NavIcon name="chat" size={28} />
            </span>
            <h2>No conversations yet</h2>
            <p>
              {isPro
                ? 'Open a bid and choose Chat to message the business about scope, timelines or fees.'
                : 'Open a bid you received and choose Chat to ask the professional a question.'}
            </p>
            <Link to={startLink} className="rp-btn-gold">
              {isPro ? 'Go to my bids' : 'View proposals'}
            </Link>
          </div>
        ) : (
          <ul className="mi-list">
            {threads.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  className={`mi-thread ${t.unread_messages ? 'is-unread' : ''}`}
                  onClick={() => setOpen(t)}
                  aria-label={`Open chat with ${t.counterpart_name} about ${t.requirement_title}${
                    t.unread_messages ? `, ${t.unread_messages} unread` : ''
                  }`}
                >
                  <span className="mi-avatar" aria-hidden="true">
                    {(t.counterpart_name || '?').trim().charAt(0).toUpperCase()}
                    {t.counterpart_photo_url && (
                      <img
                        src={t.counterpart_photo_url}
                        alt=""
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    )}
                  </span>
                  <span className="mi-main">
                    <span className="mi-top">
                      <strong className="mi-name">{t.counterpart_name}</strong>
                      <span className="mi-time">{timeAgo(t.last_message_at)}</span>
                    </span>
                    <span className="mi-title">
                      {t.requirement_title}
                      {t.status && <StatusPill status={t.status} />}
                    </span>
                    <span className="mi-preview">
                      {t.last_is_mine ? 'You: ' : ''}
                      {t.last_message}
                    </span>
                  </span>
                  {t.unread_messages > 0 && <span className="mi-unread">{t.unread_messages}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {activeChat && <ProposalChatModal proposal={activeChat} onClose={closeChat} />}
    </>
  );
}
