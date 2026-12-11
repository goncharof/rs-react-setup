import { useId } from 'react';
import type { ChangeEvent } from 'react';
import { isUnits } from '../types';
import type { Units } from '../types';

interface UnitsSelectProps {
  value: Units;
  onChange: (units: Units) => void;
}

/** Controlled metric / imperial picker; the parent owns the selected value. */
export function UnitsSelect({ value, onChange }: UnitsSelectProps) {
  const id = useId();

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const next = event.currentTarget.value;
    if (isUnits(next)) {
      onChange(next);
    }
  }

  return (
    <div className="field">
      <label htmlFor={id}>Units</label>
      <select id={id} value={value} onChange={handleChange}>
        <option value="metric">Metric (°C)</option>
        <option value="imperial">Imperial (°F)</option>
      </select>
    </div>
  );
}
