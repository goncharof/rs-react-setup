import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorBoundary } from './ErrorBoundary';
import { ErrorTrigger } from './ErrorTrigger';

function silenceConsoleError() {
  return vi.spyOn(console, 'error').mockImplementation(() => {});
}

describe('ErrorBoundary', () => {
  it('renders its children while nothing goes wrong', () => {
    render(
      <ErrorBoundary>
        <p>All good</p>
      </ErrorBoundary>,
    );

    expect(screen.getByText('All good')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows a fallback and logs the error when a child throws', async () => {
    const consoleError = silenceConsoleError();
    const user = userEvent.setup();
    render(
      <ErrorBoundary>
        <ErrorTrigger />
      </ErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: 'Trigger test error' }));

    const fallback = screen.getByRole('alert');
    expect(fallback).toHaveTextContent('Something went wrong');
    expect(fallback).toHaveTextContent('Test error: thrown on purpose');
    expect(screen.queryByRole('button', { name: 'Trigger test error' })).not.toBeInTheDocument();
    expect(consoleError).toHaveBeenCalledWith(
      'ErrorBoundary caught an error:',
      expect.objectContaining({ message: expect.stringContaining('Test error') }),
      expect.any(String),
    );
  });

  it('renders the children again after "Try again"', async () => {
    silenceConsoleError();
    const user = userEvent.setup();
    render(
      <ErrorBoundary>
        <ErrorTrigger />
      </ErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: 'Trigger test error' }));
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Trigger test error' })).toBeInTheDocument();
  });
});
