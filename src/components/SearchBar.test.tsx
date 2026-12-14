import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchBar } from './SearchBar';

function setup() {
  const onSearch = vi.fn();
  const user = userEvent.setup();
  render(<SearchBar onSearch={onSearch} />);
  return {
    onSearch,
    user,
    cityInput: screen.getByRole('searchbox', { name: 'City' }),
    unitsSelect: screen.getByRole('combobox', { name: 'Units' }),
    searchButton: screen.getByRole('button', { name: 'Search' }),
  };
}

describe('SearchBar', () => {
  it('shows what the user types', async () => {
    const { user, cityInput } = setup();

    await user.type(cityInput, 'Berlin');

    expect(cityInput).toHaveValue('Berlin');
  });

  it('searches for the trimmed city in metric units by default', async () => {
    const { user, cityInput, searchButton, onSearch } = setup();

    await user.type(cityInput, '  Berlin ');
    await user.click(searchButton);

    expect(onSearch).toHaveBeenCalledExactlyOnceWith('Berlin', 'metric');
  });

  it('searches in the units picked next to the Search button', async () => {
    const { user, cityInput, unitsSelect, searchButton, onSearch } = setup();

    await user.selectOptions(unitsSelect, 'Imperial (°F)');
    await user.type(cityInput, 'Paris');
    await user.click(searchButton);

    expect(unitsSelect).toHaveValue('imperial');
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('Paris', 'imperial');
  });
});

describe('SearchBar — submitting', () => {
  it('searches when Enter is pressed in the input', async () => {
    const { user, cityInput, onSearch } = setup();

    await user.type(cityInput, 'Oslo{Enter}');

    expect(onSearch).toHaveBeenCalledExactlyOnceWith('Oslo', 'metric');
  });

  it('keeps the city in the input after searching', async () => {
    const { user, cityInput, searchButton } = setup();

    await user.type(cityInput, 'Oslo');
    await user.click(searchButton);

    expect(cityInput).toHaveValue('Oslo');
  });

  it('does not search for an empty or blank city', async () => {
    const { user, cityInput, searchButton, onSearch } = setup();

    await user.click(searchButton);
    await user.type(cityInput, '   ');
    await user.click(searchButton);

    expect(onSearch).not.toHaveBeenCalled();
  });
});
