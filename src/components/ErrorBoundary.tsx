import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * The one class component in the app: catching an error thrown while rendering needs
 * `getDerivedStateFromError` / `componentDidCatch`, and those have no hook equivalent.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  /** Render phase: switch to the fallback UI. Must stay pure. */
  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  /** Commit phase: the place for side effects such as logging. */
  componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error('ErrorBoundary caught an error:', error, info.componentStack);
  }

  /** Clearing the error re-mounts the children from scratch. */
  handleReset = (): void => {
    this.setState({ error: null });
  };

  render(): ReactNode {
    const { error } = this.state;

    if (error === null) {
      return this.props.children;
    }

    return (
      <div className="error-fallback" role="alert">
        <h2>Something went wrong</h2>
        <p>The dashboard hit an unexpected error. Your saved locations are safe.</p>
        <p className="error-fallback__details">{error.message}</p>
        <button type="button" className="button" onClick={this.handleReset}>
          Try again
        </button>
      </div>
    );
  }
}
