import { useId } from 'react';
import type { ReactNode } from 'react';
import type { Units, Weather } from '../types';
import { describeWeatherCode, formatTemperature } from '../utils/weather';

interface WeatherCardProps {
  name: string;
  units: Units;
  weather?: Weather;
  /** Status line, error message and action buttons — supplied by whoever renders the card. */
  children?: ReactNode;
}

const TIME_FORMAT = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });

/** Presentational: shows one place and its weather in that place's own units. */
export function WeatherCard({ name, units, weather, children }: WeatherCardProps) {
  const headingId = useId();

  return (
    <article className="weather-card" aria-labelledby={headingId}>
      <h3 id={headingId} className="weather-card__name">
        {name}
      </h3>
      {weather ? (
        <div className="weather-card__reading">
          <p className="weather-card__temperature">{formatTemperature(weather.tempC, units)}</p>
          <p className="weather-card__conditions">{describeWeatherCode(weather.code)}</p>
          <p className="weather-card__updated">Updated {TIME_FORMAT.format(weather.fetchedAt)}</p>
        </div>
      ) : (
        <p className="weather-card__empty">No weather data yet.</p>
      )}
      {children}
    </article>
  );
}
