import { useState } from 'react';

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
  const name = `af-q-${index}`;
  return (
    <fieldset className="af-question">
      <legend>
        <span className="af-pill">
          {index + 1} of {total}
        </span>
        <span className="af-question-text">{item.question}</span>
      </legend>
      <div className="af-options">
        {item.options.map((opt) => (
          <label key={opt} className={`af-option ${answer.choice === opt ? 'is-selected' : ''}`}>
            <input
              type="radio"
              name={name}
              checked={answer.choice === opt}
              onChange={() => onChange({ choice: opt, other: answer.other })}
            />
            <span>{opt}</span>
          </label>
        ))}
        <label className={`af-option ${answer.choice === '__other' ? 'is-selected' : ''}`}>
          <input
            type="radio"
            name={name}
            checked={answer.choice === '__other'}
            onChange={() => onChange({ choice: '__other', other: answer.other })}
          />
          <span>Other (please specify)</span>
        </label>
        {answer.choice === '__other' && (
          <input
            className="af-input"
            type="text"
            autoFocus
            maxLength={300}
            value={answer.other}
            placeholder="Type your answer"
            onChange={(e) => onChange({ choice: '__other', other: e.target.value })}
          />
        )}
      </div>
    </fieldset>
  );
}

export function SkillChips({ options, selected, onChange, max = 10 }) {
  const [custom, setCustom] = useState('');
  const all = Array.from(new Set([...selected, ...options]));

  const toggle = (skill) => {
    if (selected.includes(skill)) onChange(selected.filter((s) => s !== skill));
    else if (selected.length < max) onChange([...selected, skill]);
  };

  const add = () => {
    const skill = custom.trim().slice(0, 100);
    if (!skill) return;
    if (!selected.includes(skill) && selected.length < max) onChange([...selected, skill]);
    setCustom('');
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
      <div className="af-add-skill">
        <input
          className="af-input"
          type="text"
          value={custom}
          maxLength={100}
          placeholder="Add another skill"
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="af-btn af-btn-ghost" onClick={add} disabled={selected.length >= max}>
          Add
        </button>
      </div>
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

