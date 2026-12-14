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
  boundary, because `weather.tempC` is the fixed stored unit.
  Accepted by the student on 2026-12-11 ("agree with everything"); no reason of their own given.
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
  the pure logic (reducer, helpers) directly.
  Accepted by the student on 2026-12-11 ("agree with everything"); no reason of their own given.
  Justification given by the student on 2026-12-14 — see "Student's justifications" below.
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
  Asked again on 2026-12-11; the reply was "agree with everything" — no reason of their own given.
  Justification given by the student on 2026-12-14 — see "Student's justifications" below.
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
  Accepted by the student on 2026-12-11 ("agree with everything"); no reason of their own given.
  Justification given by the student on 2026-12-14 — see "Student's justifications" below.
- **Concepts explained:** A custom hook is a function that calls other hooks; it shares stateful
  _logic_, not state — every caller gets its own copy. The lazy initializer `useState(() => read())`
  runs once, so storage is not parsed on every render. Writing to `localStorage` is a side effect, so
  it lives in `useEffect`, not in the render body.
- **TODO:** `useWeatherSearch`, `useSavedLocations`, components.

## 2026-12-11 — Fetching in `useEffect` and cleanup

- **Did:** Added `src/hooks/useWeatherSearch.ts`. The submit handler only stores _what_ to fetch (a
  `request` object) and flips the state to `loading`; an effect keyed on that request performs the
  fetch and writes `success` / `error`. Tests cover the loading → result / error paths, a repeated
  search, a late response from a superseded search, and unmount.
- **Options considered:** How an effect cleans up a request that is no longer wanted.
  `AbortController` — really cancels the request, but an abort must be told apart from a real
  failure. An `ignore` flag — simpler, but the request still runs to the end and its result is just
  dropped. Reading: `docs/hooks.md` → _Basic Hooks_ (`useEffect`).
- **Decision & justification:** Declined by student — handed the choice to the AI. AI's provisional
  pick: `AbortController`, because it stops the superseded request instead of only hiding its result,
  and `signal.aborted` doubles as the "ignore" check before every state update.
  Accepted by the student on 2026-12-11 ("agree with everything"); no reason of their own given.
  Justification given by the student on 2026-12-14 — see "Student's justifications" below.
- **Concepts explained:** An effect's cleanup runs before the effect re-runs and on unmount — that is
  the one place to cancel what the effect started. Without it, a slow first response can arrive after
  a faster second one and overwrite it (a race condition), or update state on an unmounted component.
  The effect depends on the `request` object, not on the city text, so typing does not fetch and
  searching the same city twice still does.
- **TODO:** Search UI, saved list with per-item refetch, Error Boundary.

## 2026-12-11 — Search UI: layout, loading and error states

- **Did:** Added `SearchBar` (controlled city input + `UnitsSelect` next to the Search button),
  `WeatherCard`, `SearchResult` (hint / loading / error / result) and `Dashboard`, which connects them
  to `useWeatherSearch`; `App` is now the page shell. Styles are plain CSS in `src/App.css`.
  Integration tests in `src/App.test.tsx` drive the real UI with `userEvent` against the mocked
  network.
- **Options considered:** How to split the UI — one large `App`, or small presentational components
  fed by one stateful container. Where the form state lives — inside `SearchBar` (only the submitted
  value leaves it), or lifted to the parent.
- **Decision & justification:** Declined by student — handed the choice to the AI. AI's provisional
  pick: a stateful `Dashboard` plus presentational components; the city text and the units stay local
  to `SearchBar`, because nothing else needs them until the form is submitted.
  Accepted by the student on 2026-12-11 ("agree with everything"); no reason of their own given.
- **Concepts explained:** A controlled input takes its `value` from state and reports edits through
  `onChange`, so React state is the single source of truth. The results area renders exactly one of
  four states, so "loading" and "error" can never show together. `<output>` has the implicit `status`
  role and `role="alert"` announces errors to screen readers — and both give the tests stable,
  user-facing queries.
- **TODO:** Saved list, persistence wiring, Error Boundary.

## 2026-12-11 — Saved locations: list, per-item refetch, persistence

- **Did:** Added `useSavedLocations` (`useReducer(savedLocationsReducer)` seeded from and mirrored to
  `useLocalStorage`), `SavedLocations` / `SavedLocationItem`, and a "Save location" button on the
  current result. Each list item runs its own effect: when the reducer marks it `loading`, the item
  fetches and dispatches `fetch_succeeded` / `fetch_failed`. Tests cover add, remove, refetch
  (progress, new reading, units, single request), a failed refetch with retry, cancelling on removal,
  and persistence across a reload.
- **Options considered:** Where the per-item refetch effect lives — one effect in the parent that
  walks the whole list and tracks a controller per item, or one effect per list item. How to combine
  the reducer with persistence — initialise it from storage and write on change inline, or go through
  the reusable `useLocalStorage` hook.
- **Decision & justification:** Declined by student — handed the choice to the AI. AI's provisional
  pick: one effect per item, because each request then shares the lifetime of the component that
  shows it (removing an item unmounts it and aborts its request, with no bookkeeping); persistence
  goes through `useLocalStorage`, as Feature 5 requires.
  Accepted by the student on 2026-12-11 ("agree with everything"); no reason of their own given.
- **Concepts explained:** The Refresh button does not fetch; it dispatches `refetch_requested`, the
  reducer flips the item to `loading`, and the effect reacts to that state — so a double click or a
  re-render cannot start a second request. `key={location.id}` keeps each item's effect attached to
  the right location when the list changes. "Is the current result already saved?" is derived during
  render from the list instead of being stored as extra state.
- **TODO:** Error Boundary with a test trigger; deploy.

## 2026-12-11 — Error Boundary and the test trigger

- **Did:** Added `ErrorBoundary` (the only class component: `getDerivedStateFromError` switches to
  the fallback, `componentDidCatch` logs with `console.error`) and `ErrorTrigger`, a "Trigger test
  error" button. `App` wraps the dashboard and the trigger in the boundary; the page header stays
  outside. The fallback shows what happened, the error message and a "Try again" button that clears
  the error and re-mounts the dashboard. Tests cover the fallback, the logging and the recovery.
- **Options considered:** Where the boundary sits — around the whole app, or only around the
  dashboard so the page shell survives. How the user recovers — a "Try again" button that resets the
  boundary, or asking for a page reload. How the test button fails — throwing in the click handler,
  or setting state so that the next render throws. Reading: `docs/README.md` → the Error Boundary
  link.
- **Decision & justification:** Declined by student — handed the choice to the AI. AI's provisional
  pick: the boundary wraps the dashboard only, so the header stays visible; recovery is an in-place
  "Try again", which is safe because the saved list is re-read from `localStorage` on re-mount; the
  button sets state and the render throws, because a boundary does not catch errors from event
  handlers.
  Accepted by the student on 2026-12-11 ("agree with everything"); no reason of their own given.
  Justification given by the student on 2026-12-14 — see "Student's justifications" below.
- **Concepts explained:** Error boundaries catch errors thrown during rendering (and in lifecycle
  methods) of the tree below them — not in event handlers, async code or the boundary itself; that
  is why failed fetches are handled as state (`error` status) and never reach the boundary.
  `getDerivedStateFromError` runs during render and must be pure; `componentDidCatch` runs after
  commit and is where logging belongs. There is no hook for either, hence the class.
- **TODO:** Deploy the app and add the live link to the pull request.

## 2026-12-11 — Verification and session wrap-up

- **Did:** Added an inline favicon to `index.html` (the missing `/favicon.ico` was the only console
  error on load). Checked the production build in a real browser against the live Open-Meteo API:
  search in both unit systems, save, per-item refresh, remove, an unknown city, reload (the list
  persists) and the Error Boundary trigger with recovery; the console stays clean until the test
  error is thrown. `pnpm lint`, `pnpm format`, `pnpm build` pass; `pnpm coverage` reports 99%
  statements / 93% branches over 89 tests.
- **Options considered:** None — no design choice in this step.
- **Decision & justification:** No new decision. Still open from the entries above: the student's own
  justification is owed for `useReducer` (the student's choice) and for every decision that was
  delegated to the AI — effect cleanup, the custom-hook boundary, the Error Boundary design, the test
  strategy and the component split.
- **Concepts explained:** None new in this step.
- **TODO:** Deploy the app (GitHub Pages / Netlify / Vercel), push the branch and open the pull
  request into `functional-components` with the live link.

## 2026-12-11 — Deployment

- **Did:** Set `base: './'` in `vite.config.ts` so the build uses relative asset URLs, pushed the
  working branch, and published the production build to GitHub Pages (branch `gh-pages`, folder
  `functional-components/`). Live: <https://goncharof.github.io/rs-react-setup/functional-components/>.
  CI on the working branch is green.
- **Options considered:** GitHub Pages, Netlify or Vercel. Publishing at the site root, or in a folder
  per module so that later tasks can be deployed next to this one.
- **Decision & justification:** Proposed by the AI — GitHub Pages, because the repository is public
  and no extra account is needed, with a folder per module to leave room for the next tasks — and
  approved by the student ("do the push and deploy") without a justification of their own.
- **Concepts explained:** With an absolute base (`/`) the built `index.html` requests `/assets/...`
  from the domain root, which fails when the app is served under `/rs-react-setup/...`; a relative
  base makes the same build work at any path.
- **TODO:** Open the pull request into `functional-components` with the live link.

## 2026-12-11 — Deployment moved to the template's Pages workflow

- **Did:** Opened the pull request into `functional-components`. Found that the template ships its
  own deploy workflow on `main` ("Deploy course modules to Pages"), which publishes a module after
  every green CI run. The manual `gh-pages` deployment from the previous entry had put Pages into
  branch mode, so that workflow failed ("Branch main is not allowed to deploy to github-pages").
  Switched the Pages source to GitHub Actions, re-ran the workflow, removed the manual `gh-pages`
  branch and reverted `base: './'` — the workflow passes the base path to the build itself. The live
  link is unchanged and was re-checked in a browser.
- **Options considered:** Keep the manual `gh-pages` deployment, or use the template's workflow.
- **Decision & justification:** Proposed by the AI to fix its own earlier step — the template's
  workflow, because it redeploys on every push and keeps the next modules deployable — and approved
  by the student ("do it") without a justification of their own.
- **Concepts explained:** A `workflow_run` workflow runs from the default branch, so the
  `github-pages` environment must allow `main` to deploy; a branch-mode Pages site only allows its
  publishing branch.
- **TODO:** Add a screenshot and the deadline to the pull request description; the student's
  justifications listed in the wrap-up entry are still owed.

## 2026-12-11 — Review clean-up: comments and the pull request description

- **Did:** Removed the explanatory comments from the source (the reasoning stays in this log). The
  intentionally empty `catch` in `useLocalStorage` became a small `writeStoredValue` helper, so the
  linter needs no comment there. Added a screenshot to the pull request description; the image lives
  on a separate `pr-assets` branch, so it is not part of the diff.
- **Options considered:** Keep the "why" comments next to the code, or follow the cross-check
  guidance ("ideally no comments at all") and keep the explanations only in this log.
- **Decision & justification:** Requested by the student ("do all the points") after the AI pointed
  out the cross-check guidance; no justification of their own.
- **Concepts explained:** None new in this step.
- **TODO:** Fill in the deadline in the pull request description; the student's justifications listed
  in the wrap-up entry are still owed.

## 2026-12-11 — Decisions accepted by the student

- **Did:** Asked the student for a one-line justification of each decision — state tool, effect
  cleanup, custom-hook boundary, Error Boundary design, test strategy. The student replied "agree
  with everything". The "justification still owed" status lines in the entries above were replaced
  with that outcome; nothing else in those entries was changed.
- **Options considered:** Give a reason in the student's own words for each decision, or accept the
  AI's picks as they are.
- **Decision & justification:** The student kept `useReducer` and accepted every pick made by the AI.
  No justification in the student's own words was given for any of them.
- **Concepts explained:** None in this step.
- **TODO:** Fill in the deadline in the pull request description.

## 2026-12-14 — Student's justifications for the five decisions

- **Did:** No code changes. The student sent a one-line justification for each of the five decisions
  (written in Russian, translated by the AI). They were given after the implementation was finished
  and after the AI's picks and reasons were already in this log. The five matching entries above now
  point here; their earlier wording is kept.
- **Options considered:** The same pairs as in the entries above: `useState` or `useReducer`; an
  `ignore` flag or `AbortController`; only the required `useLocalStorage` or three hooks; a boundary
  around the whole app or around the dashboard, with a page reload or a "Try again" reset; a stubbed
  `fetch` or MSW.
- **Decision & justification:** The student's own words (translated):
  - `useReducer`: "The list has several related actions (add, remove, prevent a duplicate), and it is
    more convenient to keep all the transitions in one pure function that is easy to test separately."
  - `AbortController`: "It really aborts the outdated request (on a repeated Search before the
    response arrives, or when a city is removed while it is being refreshed) instead of just hiding
    the response, as an `ignore` flag does; the `signal.aborted` check before `setState` keeps a
    cancelled request from changing the state."
  - Custom hooks: "I keep all three: the component only renders, while the search and the saved
    cities are tested in isolation from the UI."
  - Error Boundary: "Agree: an error in the dashboard must not bring down the header, and 'Try again'
    resets only the failed part without a page reload."
  - Network mocks: "`vi.stubGlobal`: there are only a couple of endpoints here, and an extra
    dependency does not pay off; I would take MSW once the API grows or the mocks are also needed in
    the browser."
- **Concepts explained:** The student's first wording for `AbortController` spoke of saving requests
  "on fast typing" and of ignoring `AbortError` in a `catch`. The AI pointed out that a request is
  sent only on submit, and that the code checks `signal.aborted` before each state update instead of
  catching `AbortError`; the student then reworded the justification.
- **TODO:** None.
