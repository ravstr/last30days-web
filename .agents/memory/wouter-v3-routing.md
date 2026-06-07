---
name: Wouter 3.10.0 routing behavior
description: How Switch/Route matching works in Wouter 3.10.0 — exact vs prefix, and the correct catch-all pattern for nested layout routes.
---

## Rule
In Wouter 3.10.0, `<Switch>` uses **exact** matching for every route by default.
`<Route path="/">` only matches the literal path `/`, not `/anything-else`.

## Why
The `Switch` calls `matchRoute(parser, element.props.path, location, element.props.nest)`.
`element.props.nest` is `undefined` unless you explicitly add the `nest` prop to the Route.
Without `nest`, the `loose` arg to regexparam is falsy → the regex is anchored at the end (`$`) → exact match only.

## Symptom
Home page (`/`) renders fine. All sub-routes (`/results/:id`, `/history`, etc.) show a completely blank/black page with `<div id="root"></div>` empty in DevTools. Only components rendered *outside* the Router (like `<Toaster>`) are visible.

## Correct catch-all pattern (for Layout wrapper)
Use a **path-less `<Route>`** as the catch-all in the outer `<Switch>`:
```tsx
<Switch>
  <Route path="/share/:slug" component={SharedBrief} />
  <Route>           {/* no path = uses "*" internally = matches everything */}
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/results/:id" component={Result} />
        <Route path="/history" component={History} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  </Route>
</Switch>
```
The path-less outer `<Route>` only renders when no earlier route matches.
The inner `<Switch>` sees the full URL and matches sub-routes with exact patterns as intended.

## What does NOT work
- `<Route path="/">` — exact match, only catches `/`
- `<Route path="/:rest*">` — the `*` splat does extend the match but the `nest` behavior is needed for the inner router base to be set correctly; without `nest` the inner Switch sees `results/2` without leading `/` and fails to match `/results/:id`

## How to apply
Any time you add nested routes with a layout wrapper in a Wouter 3.x app, use a path-less `<Route>` for the wrapper unless you explicitly want `nest` semantics.
