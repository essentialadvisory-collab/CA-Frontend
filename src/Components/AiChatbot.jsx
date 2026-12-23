import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { aiApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import './AiChatbot.css';

const QUICK_PROMPTS = {
  guest: [
    'Find a CA for GST notice',
    'How do I register as a Professional?',
    'What services does RightPro cover?',
  ],
  business: [
    'Help me post a GST requirement',
    'How does professional matching work?',
    'What documents can I attach?',
  ],
  professional: [
    'How do I complete KYC verification?',
    'When do matched leads unlock?',
    'Tips to improve my match score',
  ],
  admin: [
    'How do I approve pending KYC?',
    'How does manual matching work?',
  ],
};

export default function AiChatbot() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const userRole = user?.role || 'guest';

  const isAdminRoute =
    location.pathname.startsWith('/admin') || location.pathname === '/login/admin';

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hi! I am RightPro AI. Ask me about posting a requirement, finding a CA/CS/Legal expert, or completing Professional KYC.',
    },
  ]);

  const listRef = useRef(null);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendMessage = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const nextUserMsg = { role: 'user', content: trimmed };
    const nextHistory = [...messages, nextUserMsg];
    // Empty assistant bubble that fills in as the reply streams.
    setMessages([...nextHistory, { role: 'assistant', content: '', streaming: true }]);
    setInput('');
    setSending(true);

    const payload = {
      message: trimmed,
      history: messages
        .filter((m) => m.content)
        .slice(-6)
        .map(({ role, content }) => ({ role, content })),
      currentPath: location.pathname,
      userRole,
    };

    // Replace the last (streaming) assistant message.
    const updateLast = (update) =>
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = { ...copy[copy.length - 1], ...update(copy[copy.length - 1]) };
        return copy;
      });

    let received = false;
    try {
      const res = await aiApi.chatStream(payload, {
        onDelta: (text) => {
          received = true;
          updateLast((m) => ({ content: m.content + text }));
        },
      });
      updateLast(() => ({ streaming: false, suggestedAction: res.suggestedAction || null }));
    } catch {
      if (received) {
        // Stream broke mid-answer: keep the partial reply.
        updateLast(() => ({ streaming: false }));
      } else {
        // Streaming unavailable: fall back to the regular endpoint.
        try {
          const res = await aiApi.chat(payload);
          updateLast(() => ({
            content: res.reply,
            streaming: false,
            suggestedAction: res.suggestedAction || null,
          }));
        } catch {
          updateLast(() => ({
            content: 'Unable to reach RightPro AI right now. Please try again in a moment.',
            streaming: false,
          }));
        }
      }
    } finally {
      setSending(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Voice input is not supported in this browser. Please type your question below.',
        },
      ]);
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    setListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput(transcript);
      }
      setListening(false);
    };

    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  if (isAdminRoute) {
    return null;
  }

  const prompts = QUICK_PROMPTS[userRole] || QUICK_PROMPTS.guest;

  return (
    <>
      {open && (
        <section className="rp-ai-drawer" aria-label="RightPro AI Assistant">
          <header className="rp-ai-header">
            <div>
              <strong>RightPro AI Assistant</strong>
              <small>Instant help across all RightPro services</small>
            </div>
            <button
              type="button"
              className="rp-ai-close"
              onClick={() => setOpen(false)}
              aria-label="Close AI chat"
            >
              ✕
            </button>
          </header>

          <div className="rp-ai-messages" ref={listRef}>
            {messages.map((msg, idx) => (
              <div key={idx} className={`rp-ai-msg ${msg.role}`}>
                <div className="rp-ai-msg-text">
                  {msg.content || (msg.streaming ? 'Thinking...' : '')}
                  {msg.streaming && msg.content && <span className="rp-ai-cursor" aria-hidden="true" />}
                </div>
                {msg.suggestedAction?.path && (
                  <button
                    type="button"
                    className="rp-ai-action-btn"
                    onClick={() => {
                      setOpen(false);
                      navigate(msg.suggestedAction.path);
                    }}
                  >
                    {msg.suggestedAction.label} →
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="rp-ai-prompts">
            {prompts.map((p) => (
              <button
                key={p}
                type="button"
                className="rp-ai-prompt-chip"
                onClick={() => sendMessage(p)}
              >
                {p}
              </button>
            ))}
          </div>

          <form
            className="rp-ai-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask RightPro AI..."
            />
            <button
              type="button"
              className={`rp-ai-mic-btn ${listening ? 'is-listening' : ''}`}
              onClick={handleVoiceInput}
              title="Speak your question"
            >
              {listening ? '...' : 'Mic'}
            </button>
            <button type="submit" className="rp-ai-send-btn" disabled={sending || !input.trim()}>
              Send
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="rp-ai-fab"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle RightPro AI Assistant"
      >
        <span className="rp-ai-fab-dot" aria-hidden="true" />
        <span>{open ? 'Close AI' : 'Ask RightPro AI'}</span>
      </button>
    </>
  );
}
