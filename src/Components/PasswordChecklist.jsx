import { PASSWORD_RULES } from '../lib/passwordPolicy';
import './PasswordChecklist.css';

export default function PasswordChecklist({ password = '', id }) {
  return (
    <ul className="pw-checklist" id={id} aria-label="Password requirements">
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(password);
        return (
          <li key={rule.id} className={ok ? 'is-met' : ''}>
            <span className="pw-check-icon" aria-hidden="true">{ok ? '✓' : '•'}</span>
            {rule.label}
            <span className="pw-sr-only">{ok ? ' (met)' : ' (not met)'}</span>
          </li>
        );
      })}
    </ul>
  );
}
