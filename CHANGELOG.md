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
