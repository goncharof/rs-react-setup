import './App.css';
import { Dashboard } from './components/Dashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ErrorTrigger } from './components/ErrorTrigger';

export function App() {
  return (
    <div className="app">
      <header className="app__header">
        <h1>Weather Dashboard</h1>
        <p>Search for a city, check its current weather and keep the places you care about.</p>
      </header>
      <main>
        {/* The page header stays outside, so a crash in the dashboard never blanks the whole page. */}
        <ErrorBoundary>
          <Dashboard />
          <div className="app__footer">
            <span>Error Boundary demo:</span>
            <ErrorTrigger />
          </div>
        </ErrorBoundary>
      </main>
    </div>
  );
}
