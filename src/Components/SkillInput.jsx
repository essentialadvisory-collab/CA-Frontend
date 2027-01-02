import { useId, useMemo, useRef, useState } from 'react';
import { SKILL_LIBRARY } from '../content/skills';
import './SkillInput.css';

/**
 * Type a skill and add it, one after another. Suggestions (from `pool` plus the common skills
 * library) filter as you type; ↑/↓ moves, Enter or click adds, and the box stays focused and
 * empty for the next skill.
 */
export default function SkillInput({ selected = [], onAdd, pool = [], max = 20, placeholder = 'Type a skill, e.g. GST Return Filing' }) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [navigated, setNavigated] = useState(false);
  const inputRef = useRef(null);
  const listId = useId();
  const full = selected.length >= max;
  const chosen = useMemo(() => new Set(selected.map((s) => s.toLowerCase())), [selected]);

  const matches = useMemo(() => {
    const q = text.trim().toLowerCase();
    const all = Array.from(new Set([...pool, ...SKILL_LIBRARY].map((s) => String(s).trim()).filter(Boolean)));
    const free = all.filter((s) => !chosen.has(s.toLowerCase()));
    if (!q) return free.slice(0, 8);
    const starts = free.filter((s) => s.toLowerCase().startsWith(q));
    const contains = free.filter((s) => !s.toLowerCase().startsWith(q) && s.toLowerCase().includes(q));
    return [...starts, ...contains].slice(0, 8);
  }, [text, pool, chosen]);

  const add = (value) => {
    const skill = String(value || '').replace(/\s+/g, ' ').trim().slice(0, 100);
    if (!skill || full) return;
    if (!chosen.has(skill.toLowerCase())) onAdd(skill);
    setText('');
    setActive(0);
    setNavigated(false);
    // Close the list so it does not cover the form; typing the next skill opens it again.
    setOpen(false);
    inputRef.current?.focus();
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setNavigated(true);
      setActive((i) => Math.min(i + 1, Math.max(matches.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setNavigated(true);
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      // Enter adds the suggestion you moved to with the arrows; otherwise exactly what you typed
      // (in the library's spelling when it is a known skill).
      const typed = text.trim().toLowerCase();
      const hit = open && navigated ? matches[active] : '';
      const known = matches.find((m) => m.toLowerCase() === typed);
      add(hit || known || text);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const showList = open && !full && matches.length > 0;
  return (
    <div className="si-wrap">
      <div className="si-row">
        <input
          ref={inputRef}
          className="si-input"
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList ? `${listId}-${active}` : undefined}
          value={text}
          maxLength={100}
          disabled={full}
          placeholder={full ? `Maximum ${max} skills added` : placeholder}
          onChange={(e) => {
            setText(e.target.value);
            setActive(0);
            setNavigated(false);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
        />
        <button type="button" className="si-add" onClick={() => add(text)} disabled={full || !text.trim()}>
          + Add Skill
        </button>
      </div>
      {showList && (
        <ul className="si-list" id={listId} role="listbox">
          {matches.map((m, i) => (
            <li
              key={m}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'is-active' : ''}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => add(m)}
            >
              + {m}
            </li>
          ))}
        </ul>
      )}
      <p className="si-hint">
        {selected.length}/{max} added · press Enter after each skill to keep adding
      </p>
    </div>
  );
}
