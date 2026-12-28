import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from './ThemeProvider';
import { THEME_STORAGE_KEY } from './themeContext';
import { useTheme } from './useTheme';

function ThemeProbe({ label = 'Theme' }: { label?: string }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button type="button" onClick={toggleTheme}>
      {label}: {theme}
    </button>
  );
}

function renderProbe() {
  return render(
    <ThemeProvider>
      <ThemeProbe />
    </ThemeProvider>,
  );
}

function preferDarkScheme(): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(prefers-color-scheme: dark)',
  }));
}

function denyAccess(): never {
  throw new DOMException('Access is denied.', 'SecurityError');
}

function probe(): HTMLElement {
  return screen.getByRole('button', { name: /^Theme:/u });
}

describe('theme context — initial theme', () => {
  it('is light by default', () => {
    renderProbe();

    expect(probe()).toHaveTextContent('Theme: light');
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });

  it('follows a dark system preference', () => {
    preferDarkScheme();

    renderProbe();

    expect(probe()).toHaveTextContent('Theme: dark');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  it('prefers the saved choice to the system preference', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    preferDarkScheme();

    renderProbe();

    expect(probe()).toHaveTextContent('Theme: light');
  });

  it('ignores a saved value it does not know', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'sepia');

    renderProbe();

    expect(probe()).toHaveTextContent('Theme: light');
  });

  it('saves nothing until the user chooses', () => {
    renderProbe();

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });
});

describe('theme context — toggling', () => {
  it('switches the theme for the consumer and on the html element', async () => {
    const user = userEvent.setup();
    renderProbe();

    await user.click(probe());

    expect(probe()).toHaveTextContent('Theme: dark');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  it('switches back on the second click', async () => {
    const user = userEvent.setup();
    renderProbe();

    await user.click(probe());
    await user.click(probe());

    expect(probe()).toHaveTextContent('Theme: light');
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });

  it('saves every choice', async () => {
    const user = userEvent.setup();
    renderProbe();

    await user.click(probe());
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    await user.click(probe());
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('gives the new theme to every consumer', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeProbe />
        <ThemeProbe label="Second" />
      </ThemeProvider>,
    );

    await user.click(probe());

    expect(probe()).toHaveTextContent('Theme: dark');
    expect(screen.getByRole('button', { name: /^Second:/u })).toHaveTextContent('Second: dark');
  });
});

describe('theme context — edge cases', () => {
  it('still works when localStorage is not available', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(denyAccess);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(denyAccess);
    const user = userEvent.setup();

    renderProbe();
    await user.click(probe());

    expect(probe()).toHaveTextContent('Theme: dark');
  });

  it('removes the attribute when the provider goes away', () => {
    const { unmount } = renderProbe();

    unmount();

    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });

  it('fails with a clear message outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(vi.fn());

    expect(() => render(<ThemeProbe />)).toThrow('useTheme must be used inside ThemeProvider');
  });
});
