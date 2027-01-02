import { useMemo } from 'react';
import { groupCategories } from '../lib/categories';

/**
 * Grouped service-category dropdown. Shows a loading state until categories arrive and
 * never lists the heading rows that came in with the services import.
 */
export default function CategorySelect({ categories, value, onChange, id, className, required = false, placeholder = 'Select your service category' }) {
  const groups = useMemo(() => groupCategories(categories), [categories]);
  const loading = !categories || categories.length === 0;
  return (
    <select
      id={id}
      className={className}
      value={loading ? '' : String(value || '')}
      onChange={(e) => onChange(e.target.value)}
      disabled={loading}
      required={required}
      aria-busy={loading || undefined}
    >
      <option value="">{loading ? 'Loading categories…' : placeholder}</option>
      {groups.map((g) => (
        <optgroup key={g.label} label={g.label}>
          {g.options.map((o) => (
            <option key={o.id} value={String(o.id)}>
              {o.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
