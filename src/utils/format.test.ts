import { formatItemCount, formatPrice } from './format';

describe('formatPrice', () => {
  it.each([
    [0, '$0.00'],
    [5, '$0.05'],
    [1250, '$12.50'],
    [4990, '$49.90'],
    [123_456, '$1,234.56'],
  ])('formats %d cents as %s', (cents, expected) => {
    expect(formatPrice(cents)).toBe(expected);
  });
});

describe('formatItemCount', () => {
  it.each([
    [0, '0 items'],
    [1, '1 item'],
    [2, '2 items'],
    [99, '99 items'],
  ])('writes %d as "%s"', (count, expected) => {
    expect(formatItemCount(count)).toBe(expected);
  });
});
