---
name: Vite API proxy
description: web-ui Vite dev server needs a proxy entry for /api routes to forward to the API server
---

The web-ui Vite dev server runs on its own port. API calls from the frontend use relative `/api/...` paths. Without a proxy, those requests hit Vite (which can't handle them) instead of the Express API server.

**Rule:** Always add a `server.proxy` entry in `vite.config.ts` for `/api` pointing to the API server's port.

```ts
server: {
  proxy: {
    "/api": { target: "http://localhost:8080", changeOrigin: true }
  }
}
```

**Why:** Replit's proxy at port 80 routes to the Vite dev server. Without forwarding, `/api/*` returns Vite's 404.

**How to apply:** Any time a new web artifact needs to talk to the api-server artifact, add this proxy block.
