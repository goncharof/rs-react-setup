import { render, screen } from '@testing-library/react';
import { WeatherCard } from './WeatherCard';

const WEATHER = { tempC: 20, code: 2, fetchedAt: 1_700_000_000_000 };

describe('WeatherCard', () => {
  it('shows the place, its temperature and the conditions', () => {
    render(<WeatherCard name="Berlin, Germany" units="metric" weather={WEATHER} />);

    const card = screen.getByRole('article', { name: 'Berlin, Germany' });
    expect(card).toHaveTextContent('20°C');
    expect(card).toHaveTextContent('Partly cloudy');
    expect(card).toHaveTextContent(/updated/iu);
  });

  it("shows the temperature in the location's own units", () => {
    render(<WeatherCard name="Austin, United States" units="imperial" weather={WEATHER} />);

    expect(screen.getByText('68°F')).toBeInTheDocument();
  });

  it('says so when there is no weather yet', () => {
    render(<WeatherCard name="Berlin, Germany" units="metric" />);

    expect(screen.getByText('No weather data yet.')).toBeInTheDocument();
  });

  it('renders the actions passed to it', () => {
    render(
      <WeatherCard name="Berlin, Germany" units="metric" weather={WEATHER}>
        <button type="button">Save location</button>
      </WeatherCard>,
    );

    expect(screen.getByRole('button', { name: 'Save location' })).toBeInTheDocument();
  });
});
