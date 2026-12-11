import { useId, useState } from 'react';
import type { ChangeEvent, SubmitEvent } from 'react';
import type { Units } from '../types';
import { UnitsSelect } from './UnitsSelect';

interface SearchBarProps {
  onSearch: (city: string, units: Units) => void;
}

export function SearchBar({ onSearch }: SearchBarProps) {
  const [city, setCity] = useState('');
  const [units, setUnits] = useState<Units>('metric');
  const cityId = useId();

  function handleCityChange(event: ChangeEvent<HTMLInputElement>) {
    setCity(event.currentTarget.value);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = city.trim();
    if (trimmed !== '') {
      onSearch(trimmed, units);
    }
  }

  return (
    <form className="search-bar" aria-label="City search" onSubmit={handleSubmit}>
      <div className="field field--grow">
        <label htmlFor={cityId}>City</label>
        <input
          id={cityId}
          type="search"
          value={city}
          onChange={handleCityChange}
          placeholder="e.g. Berlin"
          autoComplete="off"
          required
        />
      </div>
      <UnitsSelect value={units} onChange={setUnits} />
      <button type="submit" className="button button--primary">
        Search
      </button>
    </form>
  );
}
