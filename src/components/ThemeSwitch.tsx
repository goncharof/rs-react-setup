import { useTheme } from '../theme/useTheme';

export function ThemeSwitch() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      role="switch"
      className="theme-switch"
      aria-checked={theme === 'dark'}
      onClick={toggleTheme}
    >
      <span className="theme-switch__track" aria-hidden="true" />
      Dark theme
    </button>
  );
}
