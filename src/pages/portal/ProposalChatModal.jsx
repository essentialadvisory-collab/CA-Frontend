import { useEffect, useRef, useState } from 'react';
import { proposalsApi } from '../../lib/api';

const POLL_MS = 6000;

function formatMessageTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function ProposalChatModal({ proposal, onClose, onMessagesUpdated }) {
  const [messages, setMessages] = useState([]);
  const [meta, setMeta] = useState(null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [retentionDays, setRetentionDays] = useState(7);
  const [retentionNote, setRetentionNote] = useState('');
  const [closed, setClosed] = useState(false);
  const listRef = useRef(null);
  const onUpdatedRef = useRef(onMessagesUpdated);
  onUpdatedRef.current = onMessagesUpdated;

  const proposalId = proposal?.id;

  useEffect(() => {
    if (!proposalId) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    proposalsApi
      .getMessages(proposalId)
      .then((res) => {
        if (!active) return;
        setMessages(res.messages || []);
        setMeta(res.proposal || null);
        if (res.retention_days) setRetentionDays(res.retention_days);
        setRetentionNote(res.retention_note || '');
        setClosed(Boolean(res.chat_closed));
        onUpdatedRef.current?.(proposalId, {
          message_count: (res.messages || []).length,
          unread_messages: 0,
        });
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load chat messages.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [proposalId]);

  // New replies appear on their own while the chat is open and the tab is visible.
  useEffect(() => {
    if (!proposalId) return undefined;
    let active = true;
    const id = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      proposalsApi
        .getMessages(proposalId)
        .then((res) => {
          if (!active) return;
          const fresh = res.messages || [];
          setMessages((prev) => {
            const same = prev.length === fresh.length && prev[prev.length - 1]?.id === fresh[fresh.length - 1]?.id;
            return same ? prev : fresh;
          });
          if (res.retention_days) setRetentionDays(res.retention_days);
          setRetentionNote(res.retention_note || '');
          setClosed(Boolean(res.chat_closed));
        })
        .catch(() => {});
    }, POLL_MS);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [proposalId]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const send = async (e) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await proposalsApi.sendMessage(proposalId, text);
      setMessages((prev) => {
        const next = [...prev, res.message];
        onUpdatedRef.current?.(proposalId, {
          message_count: next.length,
          unread_messages: 0,
        });
        return next;
      });
      setDraft('');
    } catch (err) {
      setError(err.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const onInputKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const title = meta?.requirement_title || proposal?.requirement_title || 'Proposal chat';
  const counterpart =
    meta?.counterpart_name ||
    proposal?.professional_name ||
    proposal?.business_company ||
    proposal?.business_name ||
    'Counterpart';

  return (
    <div
      className="bp-drawer-backdrop bp-center"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="bp-dialog bp-chat-dialog" role="dialog" aria-modal="true" aria-label={`Chat about ${title}`}>
        <header className="bp-chat-head">
          <div className="bp-chat-head-text">
            <span className="bp-eyebrow">Proposal chat</span>
            <h2>{counterpart}</h2>
            <p>{title}</p>
          </div>
          <button type="button" className="bp-close" onClick={onClose} aria-label="Close chat">
            ✕
          </button>
        </header>

        {error && <div className="rp-alert rp-alert-error bp-chat-alert">{error}</div>}

        <div className="bp-chat-body" ref={listRef}>
          {loading ? (
            <p className="bp-chat-empty">Loading conversation…</p>
          ) : messages.length === 0 ? (
            <p className="bp-chat-empty">
              No messages yet. Start the conversation about scope, timelines, or deliverables.
            </p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={`bp-chat-msg ${m.is_mine ? 'is-mine' : 'is-theirs'}`}>
                {!m.is_mine && <span className="bp-chat-sender">{m.sender_name || counterpart}</span>}
                <div className="bp-chat-bubble">{m.body}</div>
                <span className="bp-chat-time">{formatMessageTime(m.created_at)}</span>
              </div>
            ))
          )}
        </div>

        <p className="bp-chat-retention">
          {closed
            ? 'This chat has closed: the project ended more than 30 days ago.'
            : retentionNote || `Messages are deleted after ${retentionDays} days.`}
        </p>

        <form className="bp-chat-form" onSubmit={send}>
          <textarea
            rows={2}
            maxLength={2000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="Write a message… (Enter to send, Shift+Enter for new line)"
            aria-label="Message"
            disabled={sending || closed}
          />
          <button type="submit" className="rp-btn-gold" disabled={sending || closed || !draft.trim()}>
            {sending ? 'Sending…' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
}
