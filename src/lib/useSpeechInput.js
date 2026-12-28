import { useEffect, useRef, useState } from 'react';

const VOICE_ERRORS = {
  'not-allowed': 'Microphone access is blocked. Allow the microphone for this site in your browser settings, then tap the mic again.',
  'service-not-allowed': 'Microphone access is blocked. Allow the microphone for this site in your browser settings, then tap the mic again.',
  'no-speech': "I didn't hear anything. Tap the mic and speak your question.",
  'audio-capture': 'No microphone was found. Check that one is connected.',
  network: 'Voice input needs an internet connection. Please type your question instead.',
};

/**
 * Browser speech-to-text for chat inputs (Indian English).
 * onText(text) receives the live transcript; onFinal(text) the finished utterance.
 * Returns { listening, note, clearNote, toggle, abort }.
 */
export default function useSpeechInput({ onText, onFinal }) {
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState('');
  const recRef = useRef(null);
  const handlers = useRef({ onText, onFinal });

  useEffect(() => {
    handlers.current = { onText, onFinal };
  });

  // Stop the microphone when the component using it goes away.
  useEffect(() => () => recRef.current?.abort(), []);

  const abort = () => recRef.current?.abort();

  const toggle = () => {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setNote('Voice input is not supported in this browser. Try Chrome, Edge or Safari, or type your question.');
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    let finalText = '';
    let failed = false;

    recognition.onstart = () => {
      setListening(true);
      setNote('Listening… speak your question.');
      handlers.current.onText?.('');
    };
    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const r = event.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      handlers.current.onText?.((finalText + interim).trim());
    };
    recognition.onerror = (event) => {
      if (event.error === 'aborted') return;
      failed = true;
      setNote(VOICE_ERRORS[event.error] || 'Voice input stopped. Please try again or type your question.');
    };
    recognition.onend = () => {
      setListening(false);
      recRef.current = null;
      if (failed) return;
      setNote('');
      const spoken = finalText.trim();
      if (spoken) handlers.current.onFinal?.(spoken);
    };

    recRef.current = recognition;
    try {
      recognition.start();
    } catch {
      recRef.current = null;
      setNote('Could not start the microphone. Please try again.');
    }
  };

  return { listening, note, clearNote: () => setNote(''), toggle, abort };
}
