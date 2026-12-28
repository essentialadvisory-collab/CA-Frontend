import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ApiClientError, assistantApi } from '../../lib/api';
import useSpeechInput from '../../lib/useSpeechInput';
import BusinessLayout from '../business/BusinessLayout';
import ProfessionalLayout from '../professional/ProfessionalLayout';
import { NavIcon } from '../business/portalUi';
import { STARTERS, loadConversation, resolveAction, saveConversation, toBlocks } from './assistantMeta';
import './Assistant.css';

function MicIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="2.5" width="6" height="12" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 2 11 13M22 2 15 22l-4-9-9-4 20-7Z" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
    </svg>
  );
}

function ReplyText({ text }) {
  return toBlocks(text).map((b, i) =>
    b.type === 'list' ? (
      <ul key={i}>
        {b.items.map((item, j) => (
          <li key={j}>{item}</li>
        ))}
      </ul>
    ) : (
      <p key={i}>{b.text}</p>
    )
  );
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <button
      type="button"
      className="as-copy"
      onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {})}
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

function Message({ msg, role, onRetry }) {
  if (msg.role === 'user') {
    return (
      <li className="as-msg is-user">
        <div className="as-bubble">{msg.content}</div>
      </li>
    );
  }
  const actions = (msg.actions || []).map((a) => resolveAction(a, role)).filter(Boolean);
  return (
    <li className={`as-msg is-ai ${msg.failed ? 'is-failed' : ''}`}>
      <span className="as-ai-mark" aria-hidden="true">
        <NavIcon name="sparkle" size={18} />
      </span>
      <div className="as-ai-body">
        <div className="as-bubble">
          {msg.content ? (
            <ReplyText text={msg.content} />
          ) : (
            <span className="as-typing" aria-label="Thinking">
              <i />
              <i />
              <i />
            </span>
          )}
          {msg.streaming && msg.content && <span className="as-cursor" aria-hidden="true" />}
        </div>
        {!msg.streaming && (actions.length > 0 || msg.failed || msg.content) && (
          <div className="as-actions">
            {actions.map((a, i) => (
              <Link key={a.to} to={a.to} className={`as-action ${i === 0 ? 'is-primary' : ''}`}>
                {a.label}
                <NavIcon name="arrow" size={15} />
              </Link>
            ))}
            {msg.failed && onRetry && (
              <button type="button" className="as-action" onClick={onRetry}>
                Try again
              </button>
            )}
            {!msg.failed && msg.content && <CopyButton text={msg.content} />}
          </div>
        )}
      </div>
    </li>
  );
}

export default function AssistantPage() {
  const { user } = useAuth();
  const role = user?.role === 'professional' ? 'professional' : 'business';
  const Layout = role === 'professional' ? ProfessionalLayout : BusinessLayout;
  const firstName = (user?.full_name || '').trim().split(/\s+/)[0];

  const [messages, setMessages] = useState(() => loadConversation(user));
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  // Keep the newest message in view while a reply streams in (the page itself scrolls).
  useEffect(() => {
    if (messages.length) window.scrollTo(0, document.documentElement.scrollHeight);
  }, [messages]);

  // Save the conversation once a reply has finished (not on every streamed word).
  useEffect(() => {
    if (!sending) saveConversation(user, messages);
  }, [sending, messages, user]);

  // Stop a reply that is still streaming when the user leaves the page.
  useEffect(() => () => abortRef.current?.abort(), []);

  // Grow the composer with its text, up to a limit.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  const send = async (text, base = messages) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const history = base
      .filter((m) => m.content && !m.failed)
      .slice(-8)
      .map(({ role: r, content }) => ({ role: r, content: content.slice(0, 3000) }));
    setMessages([...base, { role: 'user', content: trimmed }, { role: 'assistant', content: '', streaming: true }]);
    setInput('');
    setSending(true);

    const updateLast = (fn) =>
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = { ...copy[copy.length - 1], ...fn(copy[copy.length - 1]) };
        return copy;
      });

    const controller = new AbortController();
    abortRef.current = controller;
    let received = false;
    try {
      const res = await assistantApi.stream(
        { message: trimmed, history },
        {
          signal: controller.signal,
          onDelta: (delta) => {
            received = true;
            updateLast((m) => ({ content: m.content + delta }));
          },
        }
      );
      updateLast((m) => ({ content: m.content.trimEnd(), streaming: false, actions: res.actions || [] }));
    } catch (err) {
      if (controller.signal.aborted) {
        updateLast((m) => ({ content: m.content.trimEnd() || 'Stopped.', streaming: false }));
      } else if (received) {
        updateLast((m) => ({ content: m.content.trimEnd(), streaming: false }));
      } else {
        const msg =
          err instanceof ApiClientError && err.status === 429
            ? 'You’ve sent a lot of questions in a short time. Please wait a few minutes and try again.'
            : 'I couldn’t reach the assistant just now. Check your connection and try again.';
        updateLast(() => ({ content: msg, streaming: false, failed: true, retry: trimmed }));
      }
    } finally {
      abortRef.current = null;
      setSending(false);
    }
  };

  const voice = useSpeechInput({ onText: setInput, onFinal: (spoken) => send(spoken) });

  const retry = () => {
    const last = messages[messages.length - 1];
    if (!last?.retry) return;
    // Drop the failed question and its error, then ask again.
    send(last.retry, messages.slice(0, -2));
  };

  const newChat = () => {
    abortRef.current?.abort();
    voice.abort();
    setMessages([]);
    setInput('');
    inputRef.current?.focus();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(input);
    }
  };

  const empty = messages.length === 0;
  const lastIndex = messages.length - 1;

  return (
    <Layout>
      <div className="as-page">
        <section className="bp-panel as-chat" aria-label="AI Assistant">
          <header className="as-head">
            <span className="as-head-icon" aria-hidden="true">
              <NavIcon name="sparkle" size={22} />
            </span>
            <div>
              <h1>RightPro AI Assistant</h1>
              <p>
                {role === 'business'
                  ? 'Ask about your requirements, proposals, hires and account. Answers use your live RightPro data.'
                  : 'Ask about your opportunities, bids, projects, KYC and earnings. Answers use your live RightPro data.'}
              </p>
            </div>
            {!empty && (
              <button type="button" className="as-new" onClick={newChat}>
                <NavIcon name="plus" size={16} />
                New chat
              </button>
            )}
          </header>

          <div className="as-scroll">
            {empty ? (
              <div className="as-welcome">
                <h2>{firstName ? `Hi ${firstName}, how can I help?` : 'How can I help?'}</h2>
                <p>
                  I can check where things stand, compare options, draft text for you, and take you straight to the right
                  page to finish a task.
                </p>
                <div className="as-starters">
                  {STARTERS[role].map((s) => (
                    <button key={s.text} type="button" className="as-starter" onClick={() => send(s.text)}>
                      <span className="as-starter-icon" aria-hidden="true">
                        <NavIcon name={s.icon} size={18} />
                      </span>
                      {s.text}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <ol className="as-thread" aria-live="polite" aria-busy={sending}>
                {messages.map((m, i) => (
                  <Message key={i} msg={m} role={role} onRetry={i === lastIndex && m.failed ? retry : null} />
                ))}
              </ol>
            )}
          </div>

          <div className="as-compose-wrap">
            {voice.note && (
              <p className={`as-voice-note ${voice.listening ? 'is-live' : ''}`} role="status">
                {voice.note}
              </p>
            )}
            <form
              className="as-compose"
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
            >
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                maxLength={1500}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (voice.note && !voice.listening) voice.clearNote();
                }}
                onKeyDown={onKeyDown}
                placeholder={voice.listening ? 'Listening…' : 'Ask anything, or describe what you need…'}
                aria-label="Message the AI assistant"
              />
              <button
                type="button"
                className={`as-icon-btn as-mic ${voice.listening ? 'is-listening' : ''}`}
                onClick={voice.toggle}
                disabled={sending && !voice.listening}
                aria-pressed={voice.listening}
                aria-label={voice.listening ? 'Stop listening' : 'Speak your question'}
                title={voice.listening ? 'Stop listening' : 'Speak your question'}
              >
                <MicIcon />
              </button>
              {sending ? (
                <button
                  type="button"
                  className="as-icon-btn as-send"
                  onClick={() => abortRef.current?.abort()}
                  aria-label="Stop answering"
                  title="Stop"
                >
                  <StopIcon />
                </button>
              ) : (
                <button
                  type="submit"
                  className="as-icon-btn as-send"
                  disabled={!input.trim() || voice.listening}
                  aria-label="Send"
                  title="Send"
                >
                  <SendIcon />
                </button>
              )}
            </form>
            <p className="as-disclaimer">
              The assistant never changes anything by itself. Buttons open the page so you can review and confirm. AI can
              make mistakes, so check important details.
            </p>
          </div>
        </section>
      </div>
    </Layout>
  );
}
