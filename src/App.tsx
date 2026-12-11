import './App.css';
import { Dashboard } from './components/Dashboard';

export function App() {
  return (
    <div className="app">
      <header className="app__header">
        <h1>Weather Dashboard</h1>
        <p>Search for a city, check its current weather and keep the places you care about.</p>
      </header>
      <main>
        <Dashboard />
      </main>
    </div>
  );
}
