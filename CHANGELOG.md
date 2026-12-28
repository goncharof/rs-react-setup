# Decision log — Mini-shop (Task 3)

## 2026-12-24 — Session start: working branch, starter check, first decisions

- **Did:** Created `state-management_goncharof` from `state-management`, installed the dependencies
  and verified the untouched starter: `pnpm verify:harness`, `pnpm lint`, `pnpm format`, `pnpm test`
  (1 test) and `pnpm e2e` (1 smoke test against the built app) pass. Checked that the FakeStore API
  answers (20 products, CORS header present). No application code was written.
- **Options considered:** The student agreed to receive the AI's recommendations for the task's
  decisions, as in Task 2, and the AI gave them:
  - State library — Redux Toolkit or Zustand. Recommended: Zustand — selectors give the partial
    updates directly, the built-in `persist` middleware covers the cart persistence, updates are
    written as explicit new objects, and it pairs with TanStack Query in Task 4.
  - Store shape — one store with slices or a store per domain; cart items as copies of products
    or as `product id → quantity`; totals stored or derived. Recommended: a products store and a
    cart store, the cart as `id → quantity`, item count and totals derived by selectors.
  - Context or store — Recommended: the theme in Context (it changes rarely and every consumer
    has to react anyway), products and cart in the store (they change often and components read
    small parts).
  - E2E — Recommended: the four journeys from Feature 9 plus a reload, a helper module with the
    shared locators, a clean `localStorage` per test.
  - Smaller choices — product data from the FakeStore API or from a local `products.json`
    (recommended: the local file, so the deployed app and the E2E run do not depend on a
    third-party service); React Router for the two pages, as in Task 2.
- **Decision & justification:** None yet — the recommendations were sent at the end of this step
  and the student's answer is pending.
- **Concepts explained:** None yet.
- **TODO:** The student's decisions; the written Context-vs-store rationale in the student's own
  words (Feature 6); the task deadline.

> **2026-12-24 — Note:** the student named the task deadline (2026-12-28 23:58), accepted the
> recommendations listed above and said how to record them: the wording of the justifications is
> the AI's; the student assessed that reasoning and made the decisions (said on 2026-12-24,
> repeated on 2026-12-28). "Accepted by the student" in the entries below means exactly that. The
> application code, the unit tests and the E2E specs were written by the AI.

## 2026-12-24 — State library: Zustand

- **Did:** Added `zustand` 5.1.1. The app state lives in two stores created with `create`
  (`src/store/productsStore.ts`, `src/store/cartStore.ts`); components read them through selectors
  and change them only through the stores' actions.
- **Options considered:** Redux Toolkit (one store, slices with actions and reducers, a `Provider`,
  Immer inside the reducers, RTK Query in Task 4) or Zustand (stores as hooks without a provider,
  `set` with new objects, a `persist` middleware, TanStack Query in Task 4). Criteria: structure
  against boilerplate, how a component subscribes to a part of the state, how updates stay
  immutable, persistence and tooling, testing and resetting the store, the pairing with Task 4.
  Reading: `docs/state-management.md`.
- **Decision & justification:** Zustand — accepted by the student, justification in the AI's
  wording: a component subscribes with a selector and re-renders only when the selected value
  changes, which is the task's "partial updates" requirement without extra code; the built-in
  `persist` middleware covers the cart persistence; updates are written as explicit new objects, so
  nothing in the store even looks like a mutation; it pairs with TanStack Query in Task 4. Given
  up: the stricter structure of Redux Toolkit and Redux DevTools out of the box.
- **Concepts explained:** How a store with slices, actions and reducers differs from a hook store;
  that Immer lets Redux Toolkit reducers be written as if they changed the state in place; that a
  component can subscribe to one part of a store.
- **TODO:** None.

## 2026-12-24 — Store shape: products store, cart store, derived totals

- **Did:**
  - `productsStore`: `status` (`idle`, `loading`, `success`, `error`), `products`, `error` and
    `load()`. `load()` requests `products.json` once: calls made while it is loading or after a
    success do nothing, a call after an error tries again.
  - `cartStore`: `quantities` (`product id → quantity`) and the actions `add`, `setQuantity`,
    `remove` and `keepOnly`. Every action hands the current `quantities` to a pure function from
    `src/store/cart.ts`, which returns a new object built with spread/rest, or the same object when
    nothing changes. The existing object is never assigned to.
  - Selectors: `selectQuantity(id)`, `selectItemCount`, `selectCartIds`. The hook `useCartIds`
    wraps the last one in `useShallow`, so its result changes only when a product enters or leaves
    the cart. The total is computed in a selector from the products and the quantities.
  - Details chosen by the AI while implementing, not discussed beforehand: prices are kept in
    cents; a quantity is a whole number from 1 to 99; once the products are loaded, cart entries of
    products that are not in the catalog are dropped.
- **Options considered:** One store with slices or a store per domain; a cart item as a copy of the
  product or as `id + quantity`; item count and total stored or derived. Criteria: what is server
  data and what is client state, what has to be saved, what can get out of sync, which selectors
  the components need.
- **Decision & justification:** Two stores, the cart as `id → quantity`, count and total derived —
  accepted by the student, justification in the AI's wording: products are loaded data with a
  loading status, the cart is the user's own state and the only part that is saved, so the two
  change for different reasons; with `id → quantity` titles and prices exist in one place, there is
  nothing to keep in sync, the saved value stays small and a product card can subscribe to exactly
  one number; derived values cannot disagree with the lines they are computed from.
- **Concepts explained:** Keeping ids instead of copies, and computing values instead of storing
  them — briefly, as part of the recommendation.
- **TODO:** None.

## 2026-12-24 — Context vs store: theme in Context, products and cart in the store (rationale)

- **Did:** `src/theme/`: `ThemeContext` (`createContext`), `ThemeProvider` (keeps
  `'light' | 'dark'` in `useState` and provides `{ theme, toggleTheme }`) and `useTheme`
  (`useContext`; throws outside the provider). The provider wraps the whole app in `main.tsx`; the
  control, `ThemeSwitch` (a button with `role="switch"`), sits in the header. A `useEffect` in the
  provider writes the theme to the `data-theme` attribute of `<html>` — the only direct DOM access
  in the code written for this task (`main.tsx` keeps the starter's lookup of `#root`). The colours
  are CSS variables defined once with `light-dark()`; the attribute only switches `color-scheme`.
  Details chosen by the AI: the choice is saved in `localStorage`, and on the first visit the theme
  follows the system preference.
- **Options considered:** The theme in Context or in the store; the cart in Context or in the
  store. Criteria: how often the value changes, how many components read it, and that Context has
  no selective subscription. Reading: `docs/context-api.md`.
- **Decision & justification:** Accepted by the student; the rationale is in the AI's wording.
  - **Theme → Context.** The theme is one small value. It changes only when the user flips the
    switch, and when it does, the whole app is supposed to look different. Context has no selective
    subscription: every component that reads a context re-renders whenever its value changes. For
    the theme that costs nothing — the change is rare and concerns everything — and Context
    delivers the value to any depth without passing props and without a library.
  - **Cart and products → store.** The cart changes on every click, and many components each read
    a small part of it: a product card needs one number, the header needs the item count and the
    total, the cart page needs the list of ids. Inside a Context value, every one of them would
    re-render on every change. With store selectors a component re-renders only when the value it
    selected changes: adding a product re-renders its own card, not the other cards (measured in
    the unit tests with React's `Profiler`). The store also lives outside React, which is what lets
    the `persist` middleware save the cart and lets the cart logic be tested without rendering
    anything. The products are in the store because the catalog, the cart page and the header
    total all read them, and because the task asks for it.
- **Concepts explained:** Why a change in a Context value re-renders all of its consumers, and why
  a store read through selectors does not.
- **TODO:** None.

## 2026-12-24 — Cart persistence: Zustand `persist` middleware

- **Did:** `cartStore` is wrapped in `persist` (key `mini-shop:cart`). `partialize` saves only
  `quantities`. `merge` passes whatever was read through `sanitizeQuantities`, so a damaged or
  hand-edited value becomes a valid cart, possibly an empty one, instead of breaking the app. The
  storage is a small wrapper around `localStorage` whose methods never throw (private mode, full
  storage).
- **Options considered:** The library's persistence middleware, a store subscription that writes to
  `localStorage`, or a custom hook that syncs from a component. Criteria: where the sync logic
  lives, how the saved value is read back on load, testability.
- **Decision & justification:** The `persist` middleware — accepted by the student as part of the
  store recommendation, justification in the AI's wording: saving and restoring sit next to the
  store instead of inside a component; the saved cart is read synchronously when the store is
  created, so the first render already shows it; it can be tested without rendering, by importing
  the store module again with a prepared `localStorage`.
- **Concepts explained:** None beyond naming the middleware.
- **TODO:** None.

## 2026-12-24 — Router and product data: React Router with hash URLs, local `products.json`

- **Did:** Added `react-router` 8.5.5. `main.tsx` wraps the app in `HashRouter`; `App.tsx` declares
  `/` (catalog), `/cart` and `*` (not found) under one `Layout` route, which holds the header with
  the navigation, the cart summary and the theme switch. The products are 12 items in
  `public/products.json`, requested with `fetch` relative to `import.meta.env.BASE_URL` and
  validated in `src/api/products.ts`. The pictures are emoji, so the app loads nothing from other
  hosts.
- **Options considered:** React Router, TanStack Router or no router; the FakeStore API or a local
  `products.json`.
- **Decision & justification:** React Router and the local file — accepted by the student,
  justification in the AI's wording: the cart summary has to persist across navigation, so the app
  needs at least two pages, and React Router is what the student used in Task 2 (routing is not
  graded here); with a local file the deployed app and the E2E run do not depend on a third-party
  service — in Task 2 the public API answered HTTP 429 during test runs.
  The hash URLs (`…/#/cart`) were made by the AI during implementation and were not discussed
  beforehand: the repository's deploy workflow publishes the site-wide `404.html` fallback for the
  routing module only, so with path URLs a reload on `/cart` would not return this app; with hash
  URLs it does. Reported to the student in the session summary on 2026-12-28.
- **Concepts explained:** None.
- **TODO:** The student's confirmation of the hash URLs.

## 2026-12-24 — Catalog, cart page and cart summary

- **Did:**
  - Catalog (`CatalogPage`, `ProductCard`): title, category, description, price, an "Add to cart"
    button and an "N in cart" note. A card subscribes to `selectQuantity` of its own id only.
  - Cart page (`CartPage`, `CartLine`, `QuantityControl`, `CartTotals`): one line per product with
    −/+ buttons, the line total and "Remove"; below the lines, the item count and the total. The
    page subscribes to the ids in the cart and each line to its own quantity, so changing one
    quantity re-renders that line and the totals, not the other lines.
  - Cart summary (`CartSummary`): a link in the sticky header of every page, for example
    "Cart: 3 items · $112.30". It shows "…" in place of the total until the prices are loaded.
  - `ProductsGate` shows the loading status, or the error with a "Try again" button, on both pages.
  - Plain CSS in `src/App.css`; no component library.
- **Options considered:** None were put to the student for this step.
- **Decision & justification:** Made by the AI, following the store decisions above. The details —
  an "N in cart" note in the catalog instead of a stepper, "−" disabled at 1 with a separate
  "Remove", the summary as a header link rather than a flyout panel — were not raised as decisions
  before they were implemented.
- **Concepts explained:** None.
- **TODO:** None.

## 2026-12-24 — Unit tests

- **Did:** 148 Vitest + RTL tests in 13 files:
  - the cart functions and the cart store: actions, selectors, `useCartIds`, saving, restoring
    after a reload (the store module is imported again with a prepared `localStorage`), damaged
    saved data. The inputs are frozen with `Object.freeze`, so a change in place would throw.
  - the products store and the API client: loading, a single request, errors, retry, cart clean-up,
    validation of the response.
  - the theme context, through a small probe component: default, system preference, saved choice,
    toggling, the `data-theme` attribute, every consumer updated, unavailable `localStorage`, use
    outside the provider.
  - components: `ProductCard`, `CartLine`, `CartSummary`, `ThemeSwitch`. Partial updates are
    measured with React's `Profiler`: only the card or line whose quantity changed re-renders.
  - the app through its routes: loading and error states, the summary across pages, the cart page
    totals, the theme across pages, the not-found page.
  - Helpers are in `src/test/`. `vitest.setup.ts` now resets both stores, `localStorage` and the
    mocks after every test and provides `matchMedia`, which jsdom lacks. The starter's smoke test
    in `App.test.tsx` was replaced.
- **Options considered:** What to test in the store directly and what through components, how to
  test the theme context, how to mock the product API. None were put to the student.
- **Decision & justification:** Made by the AI: the cart logic and the stores are tested directly,
  the wiring through rendered components; `fetch` is replaced with a test double and the stores are
  the real ones, reset between tests.
- **Concepts explained:** None.
- **TODO:** None.

## 2026-12-24 — End-to-end tests

- **Did:** 19 Playwright tests in `e2e/`, run against the built app:
  - `cart.spec.ts` — the cart starts empty; adding updates the summary; the cart page lists the
    products with the totals; changing a quantity recalculates the line, the totals and the
    summary; a quantity cannot go below one; removing a product; removing the last one.
  - `persistence.spec.ts` — the cart across navigation (links, a change made on the cart page,
    browser back and forward) and across reloads (catalog, cart page, the value in `localStorage`).
  - `theme.spec.ts` — light by default; the switch changes the attribute and the page background;
    the theme across navigation and a reload; the cart is left as it is; a dark system preference;
    a saved choice wins over it.
  - `e2e/support/shop.ts` — role-based locators and the opening steps shared by the specs. The
    starter's `example.spec.ts` was removed.
- **Options considered:** Which journeys to cover; a helper module or inline selectors; how the
  tests stay isolated; stubbing the network or not.
- **Decision & justification:** The four journeys of Feature 9 plus a reload, a helper module and a
  clean `localStorage` per test — accepted by the student, justification in the AI's wording: these
  are the journeys the task names, and a reload is how a user sees the persistence; with a helper a
  renamed label is fixed in one place and the specs read as user steps; Playwright gives every test
  a new browser context, so `localStorage` starts empty without extra code. There is no network
  stubbing: the product data ships with the app, so the specs exercise the real file.
- **Concepts explained:** None.
- **TODO:** None.

## 2026-12-28 — Verification

- **Did:**
  - `pnpm verify:harness`, `pnpm lint` (no warnings), `pnpm format` and `tsc --noEmit` pass.
  - `pnpm coverage`: 148 tests pass; statements, branches, functions and lines are at 100%.
  - `pnpm e2e`: 19 passed on a fresh build, also with `CI=1`.
  - Deliberate breakages, each applied and reverted: 22 of 23 made the unit tests fail (changing
    the cart in place, missing limits, unchecked saved data, subscriptions to the whole cart,
    repeated loading, the theme attribute, the saved theme and others). The one that did not —
    removing `partialize` — changes nothing observable, because `JSON.stringify` drops the
    functions anyway. Three more (saved cart not read on start, theme not saved, the dark attribute
    without effect on the colours) made the E2E specs fail.
  - A defect found by the tests while they were written: a saved array was accepted as a cart.
    `isRecord` now rejects arrays.
  - The build for `/rs-react-setup/state-management/` was opened in headless Chromium: the assets
    and `products.json` load from the sub-path, a reload on `#/cart` keeps the cart, the console
    stays clean.
  - No `any` and no `ts-ignore`. Direct DOM access in the code written for this task: only
    `document.documentElement` inside the theme `useEffect`.
- **Options considered:** None — a verification step.
- **Decision & justification:** None was needed.
- **Concepts explained:** None.
- **TODO:** Commits, push, the pull request into `state-management` and the deployment link wait
  for the student's go-ahead. Deadline: 2026-12-28 23:58.

## 2026-12-28 — Deployment and pull request

- **Did:** Committed the work as six commits and pushed `state-management_goncharof` on 2026-12-28
  at 11:09 (WET), before the deadline (23:58). CI passed (checks and the E2E job) and the
  template's Pages workflow published the build:
  <https://goncharof.github.io/rs-react-setup/state-management/>. Checked the live site in headless
  Chromium: 12 products load, adding to the cart updates the summary, the cart page shows the lines
  and the totals, a quantity changed there shows in the catalog, the cart and the dark theme
  survive a reload on `#/cart`, and the console stays clean. The Task 1 and Task 2 deployments are
  still served. Opened pull request #3 into `state-management` with the task link, a screenshot
  (kept on the `pr-assets` branch, outside the diff), the live link and the self-check.
- **Options considered:** Hosting — GitHub Pages through the template's workflow, as in Tasks 1
  and 2.
- **Decision & justification:** The AI kept the earlier setup. The student approved the commits,
  the push, the screenshot upload and the pull request on 2026-12-28 ("yes, go ahead, the deadline
  is today").
- **Concepts explained:** None.
- **TODO:** The student's confirmation of the hash URLs.
