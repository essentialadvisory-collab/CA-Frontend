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

function MicIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="2.5" width="6" height="12" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0" />
      <path d="M12 17.5V21" />
      <path d="M8.5 21h7" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 2 11 13" />
      <path d="M22 2 15 22l-4-9-9-4 20-7Z" />
    </svg>
  );
}

const VOICE_ERRORS = {
  'not-allowed': 'Microphone access is blocked. Allow the microphone for this site in your browser settings, then tap the mic again.',
  'service-not-allowed': 'Microphone access is blocked. Allow the microphone for this site in your browser settings, then tap the mic again.',
  'no-speech': "I didn't hear anything. Tap the mic and speak your question.",
  'audio-capture': 'No microphone was found. Check that one is connected.',
  network: 'Voice input needs an internet connection. Please type your question instead.',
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

  const [voiceNote, setVoiceNote] = useState('');

  const listRef = useRef(null);
  const recRef = useRef(null);
  const sendRef = useRef(null);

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

  useEffect(() => {
    sendRef.current = sendMessage;
  });

  // Stop listening when the chat closes or the widget unmounts.
  useEffect(() => {
    if (!open) recRef.current?.abort();
  }, [open]);
  useEffect(() => () => recRef.current?.abort(), []);

  const handleVoiceInput = () => {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceNote('Voice input is not supported in this browser. Try Chrome, Edge or Safari, or type your question.');
      return;
    }
    if (sending) return;

    const recognition = new SpeechRec();
    recognition.lang = 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    let finalText = '';
    let failed = false;

    recognition.onstart = () => {
      setListening(true);
      setVoiceNote('Listening… speak your question.');
      setInput('');
    };
    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const r = event.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      setInput((finalText + interim).trim());
    };
    recognition.onerror = (event) => {
      if (event.error === 'aborted') return;
      failed = true;
      setVoiceNote(VOICE_ERRORS[event.error] || 'Voice input stopped. Please try again or type your question.');
    };
    recognition.onend = () => {
      setListening(false);
      recRef.current = null;
      if (failed) return;
      setVoiceNote('');
      const spoken = finalText.trim();
      if (spoken) sendRef.current?.(spoken);
    };

    recRef.current = recognition;
    try {
      recognition.start();
    } catch {
      recRef.current = null;
      setVoiceNote('Could not start the microphone. Please try again.');
    }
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

          {voiceNote && (
            <p className={`rp-ai-voice-note ${listening ? 'is-live' : ''}`} role="status">
              {listening && <span className="rp-ai-voice-wave" aria-hidden="true"><i /><i /><i /><i /></span>}
              {voiceNote}
            </p>
          )}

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
              onChange={(e) => {
                setInput(e.target.value);
                if (voiceNote && !listening) setVoiceNote('');
              }}
              placeholder={listening ? 'Listening…' : 'Ask RightPro AI...'}
              aria-label="Your question"
            />
            <button
              type="button"
              className={`rp-ai-mic-btn ${listening ? 'is-listening' : ''}`}
              onClick={handleVoiceInput}
              disabled={sending && !listening}
              title={listening ? 'Stop listening' : 'Speak your question'}
              aria-label={listening ? 'Stop listening' : 'Speak your question'}
              aria-pressed={listening}
            >
              <MicIcon />
            </button>
            <button
              type="submit"
              className="rp-ai-send-btn"
              disabled={sending || listening || !input.trim()}
              aria-label="Send"
              title="Send"
            >
              <SendIcon />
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
        <span className="rp-ai-fab-icon" aria-hidden="true">
          <MicIcon size={16} />
        </span>
        <span>{open ? 'Close AI' : 'Ask RightPro AI'}</span>
      </button>
    </>
  );
}
