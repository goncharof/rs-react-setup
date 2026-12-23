import { useId, useState } from 'react';
import type { ChangeEvent, SubmitEvent } from 'react';

interface SearchFormProps {
  initialValue: string;
  onSearch: (search: string) => void;
}

export function SearchForm({ initialValue, onSearch }: SearchFormProps) {
  const [value, setValue] = useState(initialValue);
  const inputId = useId();

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setValue(event.currentTarget.value);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(value.trim());
  }

  return (
    <form className="search-form" aria-label="Character search" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor={inputId}>Search by name</label>
        <input
          id={inputId}
          type="search"
          value={value}
          onChange={handleChange}
          placeholder="e.g. Rick"
          autoComplete="off"
        />
      </div>
      <button type="submit" className="button button--primary">
        Search
      </button>
    </form>
  );
}
