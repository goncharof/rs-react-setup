import { describeWeatherCode, formatTemperature, fromCelsius, toCelsius } from './weather';

describe('temperature conversion', () => {
  it('keeps metric readings unchanged', () => {
    expect(toCelsius(21.4, 'metric')).toBe(21.4);
    expect(fromCelsius(21.4, 'metric')).toBe(21.4);
  });

  it('converts imperial readings to and from Celsius', () => {
    expect(toCelsius(32, 'imperial')).toBeCloseTo(0);
    expect(toCelsius(212, 'imperial')).toBeCloseTo(100);
    expect(fromCelsius(100, 'imperial')).toBeCloseTo(212);
  });

  it('survives a round trip without drifting', () => {
    expect(formatTemperature(toCelsius(35.7, 'imperial'), 'imperial')).toBe('35.7°F');
  });
});

describe('formatTemperature', () => {
  it('shows Celsius for metric locations', () => {
    expect(formatTemperature(21.44, 'metric')).toBe('21.4°C');
  });

  it('shows Fahrenheit for imperial locations', () => {
    expect(formatTemperature(20, 'imperial')).toBe('68°F');
  });

  it('never shows a negative zero', () => {
    expect(formatTemperature(-0.04, 'metric')).toBe('0°C');
  });
});

describe('describeWeatherCode', () => {
  it('describes known WMO codes', () => {
    expect(describeWeatherCode(0)).toBe('Clear sky');
    expect(describeWeatherCode(95)).toBe('Thunderstorm');
  });

  it('falls back for unknown codes', () => {
    expect(describeWeatherCode(1234)).toBe('Unknown conditions');
  });
});
