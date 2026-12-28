import { screen } from '@testing-library/react';

export function cartSummary(): HTMLElement {
  return screen.getByRole('link', { name: /^Cart:/u });
}

export function cartTotals(): HTMLElement {
  return screen.getByRole('region', { name: 'Cart totals' });
}

export function themeSwitch(): HTMLElement {
  return screen.getByRole('switch', { name: 'Dark theme' });
}

export function button(name: string): HTMLElement {
  return screen.getByRole('button', { name });
}

export function link(name: string): HTMLElement {
  return screen.getByRole('link', { name });
}

export function pageTitle(name: string): HTMLElement {
  return screen.getByRole('heading', { level: 1, name });
}

export function productTitles(): (string | null)[] {
  return screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
}
