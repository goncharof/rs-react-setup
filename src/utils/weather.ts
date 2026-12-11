import type { Units } from '../types';

const FAHRENHEIT_OFFSET = 32;
const FAHRENHEIT_RATIO = 9 / 5;

/** Converts a temperature reported in the given units to Celsius (the unit we store). */
export function toCelsius(value: number, units: Units): number {
  return units === 'imperial' ? (value - FAHRENHEIT_OFFSET) / FAHRENHEIT_RATIO : value;
}

/** Converts a stored Celsius temperature to the units a location is displayed in. */
export function fromCelsius(tempC: number, units: Units): number {
  return units === 'imperial' ? tempC * FAHRENHEIT_RATIO + FAHRENHEIT_OFFSET : tempC;
}

/** "21.4°C" / "70.5°F" — one decimal at most, never "-0". */
export function formatTemperature(tempC: number, units: Units): string {
  const rounded = Math.round(fromCelsius(tempC, units) * 10) / 10;
  const value = rounded === 0 ? 0 : rounded;
  return `${value}${units === 'imperial' ? '°F' : '°C'}`;
}

/** WMO weather interpretation codes, as returned by Open-Meteo. */
const WEATHER_CODES = new Map<number, string>([
  [0, 'Clear sky'],
  [1, 'Mainly clear'],
  [2, 'Partly cloudy'],
  [3, 'Overcast'],
  [45, 'Fog'],
  [48, 'Rime fog'],
  [51, 'Light drizzle'],
  [53, 'Drizzle'],
  [55, 'Dense drizzle'],
  [56, 'Light freezing drizzle'],
  [57, 'Freezing drizzle'],
  [61, 'Light rain'],
  [63, 'Rain'],
  [65, 'Heavy rain'],
  [66, 'Light freezing rain'],
  [67, 'Freezing rain'],
  [71, 'Light snow'],
  [73, 'Snow'],
  [75, 'Heavy snow'],
  [77, 'Snow grains'],
  [80, 'Light rain showers'],
  [81, 'Rain showers'],
  [82, 'Violent rain showers'],
  [85, 'Light snow showers'],
  [86, 'Snow showers'],
  [95, 'Thunderstorm'],
  [96, 'Thunderstorm with hail'],
  [99, 'Thunderstorm with heavy hail'],
]);

export function describeWeatherCode(code: number): string {
  return WEATHER_CODES.get(code) ?? 'Unknown conditions';
}
