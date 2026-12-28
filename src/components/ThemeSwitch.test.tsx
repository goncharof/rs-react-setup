import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '../theme/ThemeProvider';
import { THEME_STORAGE_KEY } from '../theme/themeContext';
import { ThemeSwitch } from './ThemeSwitch';

function renderSwitch() {
  render(
    <ThemeProvider>
      <ThemeSwitch />
    </ThemeProvider>,
  );
  return screen.getByRole('switch', { name: 'Dark theme' });
}

describe('theme switch', () => {
  it('is off in the light theme', () => {
    expect(renderSwitch()).not.toBeChecked();
  });

  it('is on in the dark theme', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    expect(renderSwitch()).toBeChecked();
  });

  it('turns the dark theme on and off', async () => {
    const user = userEvent.setup();
    const themeSwitch = renderSwitch();

    await user.click(themeSwitch);
    expect(themeSwitch).toBeChecked();
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');

    await user.click(themeSwitch);
    expect(themeSwitch).not.toBeChecked();
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });

  it('can be operated from the keyboard', async () => {
    const user = userEvent.setup();
    const themeSwitch = renderSwitch();

    await user.tab();
    await user.keyboard(' ');

    expect(themeSwitch).toHaveFocus();
    expect(themeSwitch).toBeChecked();
  });
});
