# Decision log — Character Catalog (Task 2)

## 2026-12-15 — Session start: working branch and starter check

- **Did:** Created `routing_goncharof` from `routing`, installed the dependencies and Playwright's
  Chromium, and verified the untouched starter: `pnpm verify:harness`, `pnpm lint`, `pnpm format`,
  `pnpm test` (1 test) and `pnpm e2e` (1 smoke test against the built app) all pass. No application
  code was written.
- **Options considered:** None in this step — tooling only. The first three decisions were put to the
  student with their options, criteria and reading: the router (React Router or TanStack Router; the
  API for nested layouts, params and search params, the data-loading model, the learning cost, and
  how the choice pairs with the later state and query libraries), the mode if React Router
  (declarative or data), and the URL schema for the page, the search and the selected character
  (query string, path segments or a mix). Reading: `docs/router.md` and the TanStack Router docs.
- **Decision & justification:** None yet — the questions were asked at the end of this step and the
  student's answers are pending.
- **Concepts explained:** None yet.
- **TODO:** Router choice, mode and URL schema; then the route tree, the unit-test strategy and the
  E2E scope.

## 2026-12-23 — Router, mode and URL schema

- **Did:** No code in this step. Fixed the three decisions that the first slice depends on.
- **Options considered:** Router — React Router or TanStack Router. Mode — declarative (routes in
  JSX, components fetch for themselves) or data (route loaders). URL schema — everything in the
  query string (`/?page=2&search=rick&details=7`), everything in the path (`/2/7`), or a mix
  (`/?page=2&search=rick` for the list, `/character/7?page=2&search=rick` with the details open).
  The options were first put to the student neutrally, with criteria and reading (`docs/router.md`,
  the TanStack Router docs). The student then asked the AI to explain them in plain terms and to
  give recommendations, and the AI did:
  - React Router — the course theory and `docs/router.md` cover it; it is part of the course's
    stacks with both Redux Toolkit and Zustand, so Task 3 stays open; the app has two query
    parameters and one path parameter, so typed search params would replace only a small parsing
    function.
  - Declarative mode — there are two requests (list and details); the task asks for loading
    indicators, which are simpler to show and test when the loading state lives in the component;
    it is the same fetch-in-effect pattern with `AbortController` as in Task 1; in Task 4 a query
    library takes over data loading.
  - Mixed schema — Feature 4 asks for the details to be a route with a param rendered through an
    `Outlet`, which `/character/:id` is; the FAQ asks for `?page=1` in the URL and Feature 5 shows
    `?search=rick`; the `character/` prefix keeps `/abc` a 404 instead of a character id. Rule: the
    path owns the selected character, the query string owns the list.
- **Decision & justification:** Recommended by the AI at the student's request. The student accepted
  all three on 2026-12-23 ("on the whole I agree with your arguments, they can go into
  `CHANGELOG.md`"; written in Russian, translated by the AI). No reason in the student's own words
  was given.
- **Concepts explained:** What a router does in a SPA; `Outlet` as the counterpart of Vue Router's
  `<router-view>`; who loads the data in declarative and in data mode; path as "what is open" and
  query string as "how the list is filtered".
- **TODO:** Route tree and the layout slice; the list, search and details; unit tests; the E2E scope
  and structure decision.

## 2026-12-23 — Route tree, shared layout, About and 404

- **Did:** Added `react-router` 8 and wrapped the app in `BrowserRouter` (`src/main.tsx`), with
  Vite's `BASE_URL` as the `basename` so the same build works at `/` and under the GitHub Pages
  path. `src/App.tsx` is the route tree: a pathless layout route (`Layout`: header, navigation,
  `Outlet`) with three children — `/` (`CatalogPage`, which has its own child `character/:id`),
  `about` and `*` (`NotFoundPage`). The code in this and the following entries was written by the
  AI after the student accepted the three decisions above; the student did not write it.
- **Options considered:** Details path — `/:id` or `/character/:id`. Navigation highlight — plain
  `NavLink`, or `NavLink` plus `useMatch` so "Characters" stays highlighted while details are open.
  Root link target — `/` (the catalog adds `?page=1` itself) or a hard-coded `/?page=1`.
- **Decision & justification:** Made by the AI while implementing, inside the accepted URL schema;
  not put to the student as separate questions. `/character/:id`, so that any other first segment
  falls through to `*`; `useMatch` for the highlight, because `NavLink to="/"` is active only on
  the exact root path; links point to `/` and the catalog normalises the URL in one place.
- **Concepts explained:** A layout route has no `path`: it only wraps its children and renders the
  matched child where its `Outlet` is. `path="*"` matches whatever no other route matched, which
  is what makes the 404 work on any unknown URL. `basename` is the prefix the router strips from
  the real URL before matching and adds back when it builds links.
- **TODO:** List, pagination, search, details.

## 2026-12-23 — List, URL-synced pagination and search

- **Did:** `src/routing/catalogUrl.ts` reads `page` and `search` from the query string and builds
  it back in one canonical form (`?page=N`, plus `&search=…` when not empty). `CatalogPage` compares
  the current query string with the canonical one and, when they differ (no page, `page=abc`,
  `page=0`, an empty `search=`), redirects with `replace`. `src/api/characters.ts` is the Rick and
  Morty client: it reads the body as `unknown` and narrows it, and treats the API's 404 for "no
  results" as an empty page. `useResource(url, load)` fetches in an effect with `AbortController`.
  `Pagination` renders Previous / Next as links; `SearchForm` is a controlled input that is applied
  on submit and resets the page to 1.
- **Options considered:** Pagination controls — links or buttons with `navigate`. Search — on
  submit or while typing. Invalid page in the URL — redirect to page 1 or show an error. Loading
  state — reset it in the effect, or keep the answer together with the URL it belongs to. While
  the next page loads — keep the old list visible or show the loading indicator.
- **Decision & justification:** Made by the AI while implementing; not put to the student. Links,
  because a page is an address (it can be opened in a new tab and Back works without extra code);
  search on submit, so every history entry is a search the user asked for; redirect with `replace`,
  so Back never returns to a URL without a page; the answer is stored with its URL and "loading" is
  derived as "there is no answer for the current URL yet", so a list from another page can never
  be shown under the new URL.
- **Concepts explained:** `useSearchParams` reads the query string; `setSearchParams` and a `Link`
  with only `search` keep the current path, which is why paging does not close the details.
  `key={query.search}` on the form remounts it when the URL value changes, so Back and Forward
  also restore the text in the box without an effect. An effect's cleanup aborts the request that
  the previous URL started.
- **TODO:** Details view.

## 2026-12-23 — Details through the nested `Outlet`

- **Did:** `CatalogPage` renders the list and an `Outlet`; the child route `character/:id` renders
  `CharacterDetails` beside it. A card is a `Link` to `/character/:id` with the current query
  string; "Close" calls `navigate` to `/` with the same query string. `CharacterInfo` loads the
  character with the same `useResource` hook and shows "Loading details…", the data, an error, or
  "Character not found." (the API's 404, or an id that is not a positive integer — then no request
  is made). The selected card is marked with `aria-current`.
- **Options considered:** Close control — a `Link` or a button with `useNavigate`. Changing the
  page or the search with details open — keep them open or close them. Selected id in the parent —
  `useParams` or `useMatch`.
- **Decision & justification:** Made by the AI while implementing; not put to the student. A button
  with `useNavigate`, which is also the task's "navigate programmatically"; details stay open,
  following the accepted rule "the path owns the selected character, the query string owns the
  list"; `useMatch('/character/:id')`, because it states which URL is meant instead of relying on a
  parent route seeing its child's params.
- **Concepts explained:** The list is not requested again when details open or close: the list
  request depends only on the query string, and that does not change. Opening details pushes a
  history entry, so Back closes them.
- **TODO:** E2E tests.

## 2026-12-23 — Unit tests

- **Did:** 100 Vitest + RTL tests: the URL helpers, the API client, `useResource`, and the app
  rendered in a `MemoryRouter` — routing (page 1 added to the URL, layout, About, 404), pagination,
  search and details. `src/test/mockApi.ts` stubs `fetch` per endpoint; `src/test/renderApp.tsx`
  renders the app with a probe that shows the current URL and has a "Browser back" button.
  `pnpm coverage`: 99% statements, 99% branches.
- **Options considered:** Network — a stubbed `fetch` or MSW. Rendering — `MemoryRouter` around the
  real route tree, or each page on its own.
- **Decision & justification:** The stubbed `fetch` continues the student's Task 1 choice and reason
  ("only a couple of endpoints, an extra dependency does not pay off"); it was not asked again for
  this task. Rendering the whole route tree was chosen by the AI: the redirects, the `Outlet`s and
  the links only mean something together.
- **Concepts explained:** `MemoryRouter` keeps the history in memory, so a test can start at any
  URL and no browser is needed. The tests assert the URL and what is on the screen, not component
  state. Each key behaviour was broken on purpose once (push instead of `replace`, dropped query
  string on open and close, search that keeps the page, stale data under a new URL) to confirm
  that a test fails for it.
- **TODO:** E2E tests.

## 2026-12-23 — Verification in a browser and the API rate limit

- **Did:** Walked through the production build in headless Chromium against the live API, at `/`
  and under `/rs-react-setup/routing/`: page 1 added to the URL, Next, search, open and close
  details, Back, a direct link to details and a reload, a missing character, no matches, 404 and
  About. `pnpm verify:harness`, `pnpm lint`, `pnpm format`, `pnpm coverage`, `pnpm build` and the
  starter's E2E smoke test pass.
- **Options considered:** After many test loads some requests failed. Cause: Cloudflare in front of
  the API answered 429 (too many requests) with a page that has no CORS header, so the browser
  reports a network error. Options: repeat a failed request automatically, add a "Try again"
  button, or leave the error message as it is.
- **Decision & justification:** Made by the AI. An automatic retry (three attempts) was tried and
  measured: while the limit is active the repeats are refused as well, so it was removed. The app
  shows "Could not reach the character service…" and a reload recovers, because the whole state is
  in the URL.
- **Concepts explained:** A response without `Access-Control-Allow-Origin` is hidden from the page
  by the browser, whatever its status — `fetch` rejects as if the network had failed. Every list
  page also loads 20 images from the same host, which is what used up the limit during testing.
- **TODO:** The E2E scope and structure decision is put to the student with the AI's
  recommendation (the four journeys from Feature 9, a small helper for the catalog page, the API
  mocked with `page.route`); the answer is pending. Then commits, push, deploy and the pull
  request.

## 2026-12-23 — End-to-end tests (Playwright)

- **Did:** Replaced the starter smoke spec with 21 Playwright tests in `e2e/`: `pagination.spec.ts`,
  `search.spec.ts`, `details.spec.ts`, `not-found.spec.ts` and `navigation.spec.ts`.
  `e2e/support/catalog.ts` holds the API mock (`page.route`: 45 generated characters, 20 per page,
  a name filter, 404 for "nothing found"; any other request to the API host is aborted) and the
  catalog locators. `holdDetails` keeps the details answer back so that the loading indicator can
  be asserted. The tests were written by the AI. `pnpm e2e` passes headlessly against the
  production build, also with the CI settings (`CI=1`).
- **Options considered:** Scope — only the four journeys named in Feature 9, or more. Structure —
  locators inline in every spec, a page-object class, or a small helper module with the shared
  locators. Network — the live API, or answers mocked with `page.route`.
- **Decision & justification:** Recommended by the AI: the four journeys, one file each; a helper
  module, because three of the files use the same search box, pagination and details panel; a
  mocked API, because the live one answered 429 during testing and every list page also loads 20
  images from the same host. The student accepted on 2026-12-23 ("go ahead, in line with the
  assignment"; written in Russian, translated by the AI) and gave no reason in their own words.
  `navigation.spec.ts` (About through the navigation link) was added by the AI on top of that.
- **Concepts explained:** `page.route` intercepts requests inside the browser, so the built app
  runs unchanged while the answers are fixed; a mocked cross-origin answer still needs
  `Access-Control-Allow-Origin`. Locators by role and accessible name find what a user can find;
  the card locator matches the name exactly, because "Rick 1" is also the beginning of "Rick 11".
  Playwright assertions retry until they hold, so the specs have no manual waits. Locally
  Playwright reuses a server that already listens on the port and then does not rebuild: an early
  run used a preview server left over from the manual checks, so those were stopped and the suite
  was run again on a fresh build.
- **TODO:** Commits, push, deployment and the pull request.

## 2026-12-23 — Deployment and pull request

- **Did:** Committed the work as seven commits and pushed `routing_goncharof`. CI passed (checks and
  the E2E job), and the template's Pages workflow published the build:
  <https://goncharof.github.io/rs-react-setup/routing/>. Checked the live site in a browser: `/`
  gets `?page=1`, a direct link to `/character/7?page=2` and a reload open the details, Close
  returns to the list, an unknown path shows the 404 page, About opens; the Task 1 deployment is
  still served. Opened pull request #2 into `routing` with the task link, a screenshot (kept on
  the `pr-assets` branch, outside the diff), the live link and the self-check.
- **Options considered:** Hosting — GitHub Pages through the template's workflow (as in Task 1),
  Netlify or Vercel.
- **Decision & justification:** The AI kept the Task 1 setup. The student approved the commits, the
  push and the pull request on 2026-12-23 ("go ahead, in line with the assignment") without a
  reason of their own.
- **Concepts explained:** GitHub Pages has no rewrite rules: for a path it does not know it serves
  the site's `404.html`. The workflow copies the routing build's `index.html` there, so the app
  starts on any nested URL and the router then matches the real path (the HTTP status of that
  first response is still 404). The build gets `--base=/rs-react-setup/routing/`, and the router
  gets the same value as its `basename` from `import.meta.env.BASE_URL`.
- **TODO:** Fill in the deadline in the pull request description. Still owed by the student: a
  one-line reason in their own words for the router, the mode, the URL schema and the E2E
  structure — all four were recommended by the AI and accepted without one.
