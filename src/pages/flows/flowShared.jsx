import { useRef, useState } from 'react';
import { ApiClientError, uploadDocument } from '../../lib/api';
import SkillInput from '../../Components/SkillInput';
import { answerChoices } from './flowUtils';

export function FlowProgress({ index, total, label }) {
  const pct = Math.round(((index + 1) / total) * 100);
  return (
    <div className="af-progress" aria-label={`Step ${index + 1} of ${total}`}>
      <div className="af-progress-meta">
        <span>
          Step {index + 1} of {total}
        </span>
        <span>{label}</span>
      </div>
      <div className="af-progress-track">
        <div className="af-progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function AiThinking({ text }) {
  return (
    <div className="af-thinking" role="status" aria-live="polite">
      <span className="af-thinking-orb" aria-hidden="true" />
      <div>
        <strong>RightPro AI is working…</strong>
        <p>{text}</p>
      </div>
      <div className="af-skeleton" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

export function FlowError({ message }) {
  if (!message) return null;
  return (
    <div className="af-error" role="alert">
      {message}
    </div>
  );
}

export function QuestionCard({ item, index, total, answer, onChange }) {
  const picked = answerChoices(answer);
  const other = answer?.other || '';
  const toggle = (opt) => {
    const next = picked.includes(opt) ? picked.filter((c) => c !== opt) : [...picked, opt];
    onChange({ choices: next, other });
  };
  const optionClass = (on) => `af-option af-option-multi ${on ? 'is-selected' : ''}`;
  return (
    <fieldset className="af-question">
      <legend>
        <span className="af-pill">
          {index + 1} of {total}
        </span>
        <span className="af-question-text">{item.question}</span>
      </legend>
      <p className="af-question-hint">Select all that apply.</p>
      <div className="af-options">
        {item.options.map((opt) => {
          const on = picked.includes(opt);
          return (
            <label key={opt} className={optionClass(on)}>
              <input type="checkbox" checked={on} onChange={() => toggle(opt)} />
              <span className="af-option-box" aria-hidden="true">
                {on ? '✓' : ''}
              </span>
              <span>{opt}</span>
            </label>
          );
        })}
        <label className={optionClass(picked.includes('__other'))}>
          <input type="checkbox" checked={picked.includes('__other')} onChange={() => toggle('__other')} />
          <span className="af-option-box" aria-hidden="true">
            {picked.includes('__other') ? '✓' : ''}
          </span>
          <span>Other (please specify)</span>
        </label>
        {picked.includes('__other') && (
          <input
            className="af-input"
            type="text"
            autoFocus
            maxLength={300}
            value={other}
            placeholder="Type your answer"
            onChange={(e) => onChange({ choices: picked, other: e.target.value })}
          />
        )}
      </div>
    </fieldset>
  );
}

export function SkillChips({ options, selected, onChange, max = 10 }) {
  const all = Array.from(new Set([...selected, ...options]));

  const toggle = (skill) => {
    if (selected.includes(skill)) onChange(selected.filter((s) => s !== skill));
    else if (selected.length < max) onChange([...selected, skill]);
  };

  return (
    <div className="af-skills">
      <div className="af-skills-head">
        <span>
          {selected.length}/{max} selected
        </span>
      </div>
      <div className="af-chip-row">
        {all.map((skill) => {
          const on = selected.includes(skill);
          return (
            <button
              key={skill}
              type="button"
              className={`af-chip ${on ? 'is-on' : ''}`}
              aria-pressed={on}
              disabled={!on && selected.length >= max}
              onClick={() => toggle(skill)}
            >
              {on ? '✓ ' : '+ '}
              {skill}
            </button>
          );
        })}
      </div>
      <SkillInput selected={selected} pool={options} max={max} onAdd={(skill) => onChange([...selected, skill])} />
    </div>
  );
}

export function FlowAside({ title, points }) {
  return (
    <aside className="af-aside">
      <div className="af-aside-card">
        <h2>{title}</h2>
        <ul>
          {points.map((p) => (
            <li key={p.title}>
              <span className="af-aside-dot" aria-hidden="true" />
              <div>
                <strong>{p.title}</strong>
                <p>{p.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}


const MAX_DOC_BYTES = 5 * 1024 * 1024;
const DOC_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

/** One supporting document (PDF/JPG/PNG, max 5 MB), uploaded straight to RightPro storage. */
export function DocumentUpload({ fileName, onUploaded, onRemove, folder = 'requirements' }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (file) => {
    if (!file) return;
    setError('');
    if (!DOC_TYPES.includes(file.type)) return setError('Only PDF, JPG and PNG files are allowed.');
    if (file.size > MAX_DOC_BYTES) return setError('File is too large. The maximum size is 5 MB.');
    setUploading(true);
    try {
      const res = await uploadDocument(file, folder);
      onUploaded({ path: res.filePath, name: res.fileName || file.name });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="af-upload">
      {fileName ? (
        <div className="af-upload-file">
          <span className="af-upload-icon" aria-hidden="true">
            📄
          </span>
          <span className="af-upload-name">{fileName}</span>
          <button type="button" className="af-link" onClick={onRemove}>
            Remove
          </button>
        </div>
      ) : (
        <label
          className={`af-dropzone ${dragging ? 'is-dragging' : ''} ${uploading ? 'is-busy' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            disabled={uploading}
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <strong>{uploading ? 'Uploading…' : 'Drag & drop or click to upload'}</strong>
          <span>A notice, previous filing or any document that explains your requirement. PDF, JPG or PNG, max 5 MB.</span>
        </label>
      )}
      {error && (
        <div className="af-error" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}
