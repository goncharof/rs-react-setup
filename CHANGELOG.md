# Decision log — Weather Dashboard (Task 1)

## 2026-12-11 — Session start: branch, weather API layer

- **Did:** Created `functional-components_goncharof` from `functional-components` and verified the
  starter (lint, format, tests, build). The student asked the AI assistant to implement the task and
  to split the work into logical commits, so the code in this and the following entries was written
  by the AI. Added the domain types (`src/types.ts`, the `SavedLocation` shape from the task), unit
  helpers (`src/utils/weather.ts`) and the Open-Meteo client (`src/api/openMeteo.ts`: geocoding +
  current weather).
- **Options considered:** Weather source — Open-Meteo (suggested, key-free), another key-free API, or
  a local mock. Units — request the temperature already in the selected units, or always request
  Celsius and convert for display (the stored shape only has `tempC`).
- **Decision & justification:** Declined by student — handed the choices to the AI ("the rest is at
  your discretion"). AI's provisional picks: Open-Meteo, because it is the suggested API and needs no
  key; request in the selected units, as Feature 3 asks, and convert to Celsius once at the API
  boundary, because `weather.tempC` is the fixed stored unit. Student's own justification still owed.
- **Concepts explained:** `response.json()` is typed `any`, so the client reads it as `unknown` and
  narrows it with `typeof` checks instead of trusting the shape. Every error the API layer throws
  carries a user-readable message, so the UI only has to display it. An aborted request is re-thrown
  untouched so callers can tell "cancelled" from "failed".
- **TODO:** Reducer for the saved list, hooks, components, Error Boundary, remaining tests, deploy.

## 2026-12-11 — Test strategy and network mocking

- **Did:** Added `src/test/mockFetch.ts` (a `fetch` double routed per Open-Meteo endpoint that rejects
  on abort like the real `fetch`) and a global `afterEach` in `vitest.setup.ts` that un-stubs `fetch`,
  restores spies and clears `localStorage`. First tests: the API client and the unit helpers.
- **Options considered:** Mock the network with Vitest (`vi.fn` / `vi.stubGlobal('fetch')`) or with
  MSW (intercepts at the network level, closer to reality, but an extra dependency and setup). What to
  assert — user-visible behavior (text, roles, what was requested) vs. implementation details
  (internal state, render counts).
- **Decision & justification:** Declined by student — handed the choice to the AI. AI's provisional
  pick: Vitest mocks, because the app calls two GET endpoints and one small routed double covers them
  without a new dependency; tests assert what the user sees (RTL roles/text + `userEvent`) and test
  the pure logic (reducer, helpers) directly. Student's own justification still owed.
- **Concepts explained:** Stubbing the global `fetch` keeps tests offline and deterministic. A
  "deferred" promise lets a test hold a response in flight to check the loading state and what
  happens to a stale response.
- **TODO:** Component, hook and reducer tests; coverage ≥ 80% statements.

## 2026-12-11 — State tool for the saved-locations collection

- **Did:** Added `src/state/savedLocations.ts`: a pure `savedLocationsReducer` (actions `added`,
  `removed`, `refetch_requested`, `fetch_succeeded`, `fetch_failed`) and `restoreSavedLocations`, which
  validates data read back from storage. Both are unit-tested without rendering anything.
- **Options considered:** `useState` — less code, but the add / remove / refetch logic and the per-item
  status updates end up spread over event handlers and are harder to test in isolation. `useReducer` —
  every transition lives in one pure function that is easy to unit-test, at the cost of more
  boilerplate (action types, a `switch`). Reading: `docs/hooks.md` → _Basic Hooks_ (`useState`) and
  _Advanced Hooks_ (`useReducer`).
- **Decision & justification:** Declined by student — chose `useReducer` but gave no reason.
  Justification still owed.
- **Concepts explained:** A reducer is a pure function `(state, action) => newState`: no fetching, no
  `Date.now()`, no mutation — which is why it can be tested with plain objects. Returning the _same_
  array for a no-op action (unknown id, refetch while already loading, a late response) lets React
  skip the re-render. The lifecycle guard "only a `loading` item accepts a response" makes stale
  responses harmless.
- **TODO:** Wire the reducer into the UI with `useReducer`; persistence.

## 2026-12-11 — Persistence hook and the custom-hook boundary

- **Did:** Added `src/hooks/useLocalStorage.ts` — a generic, `useState`-like hook that reads its value
  from `localStorage` on the first render and writes it back in an effect; an optional `restore`
  callback validates stored data. Tested with `renderHook`.
- **Options considered:** Which logic becomes a custom hook and which stays inline. Extract only the
  required `useLocalStorage` (fewer layers, but the component that fetches grows), or also extract the
  fetch logic into its own hook (thinner components and a hook that can be tested on its own, at the
  price of one more abstraction). Criteria: is the logic reused, and is it easier to test in
  isolation? Reading: `docs/hooks.md` → _Custom Hooks_.
- **Decision & justification:** Declined by student — handed the choice to the AI. AI's provisional
  pick: three hooks — `useLocalStorage` (generic, reusable, required by the task), `useWeatherSearch`
  (the search request and its effect, so stale-response handling can be tested without the UI) and a
  small `useSavedLocations` that joins the reducer with persistence. The per-item refetch effect stays
  inline in the list item, because it is used in one place and is tied to that component's lifetime.
  Student's own justification still owed.
- **Concepts explained:** A custom hook is a function that calls other hooks; it shares stateful
  _logic_, not state — every caller gets its own copy. The lazy initializer `useState(() => read())`
  runs once, so storage is not parsed on every render. Writing to `localStorage` is a side effect, so
  it lives in `useEffect`, not in the render body.
- **TODO:** `useWeatherSearch`, `useSavedLocations`, components.
