# Archie

Archie is a simple home page bookmark app (PocketVue-style stack): Nuxt 4 + Nuxt UI + PocketBase in a single Go binary.

## Features (current)

- Email/password login (stay logged in via PocketBase auth store)
- Save links (title, URL) and show them like home-screen app tiles on desktop/mobile
- Click/tap a link to open it
- Optional link monitoring (periodic check) with a status dot (green = up, red = down)
- CRUD links
- PWA installable (manifest + service worker)

## Stack

- Frontend: Nuxt 4, `@nuxt/ui`, Tailwind CSS, PocketBase JS SDK
- Backend: Go + PocketBase (serves embedded frontend in production)

## Local development (single command)

From the repo root:

```bash
pnpm install
(cd frontend && pnpm install)
pnpm dev
```

- Frontend: http://localhost:3000
- PocketBase admin/API: http://localhost:8090

On first run, create a PocketBase superuser at `http://localhost:8090/_/`.

Seed demo user (optional):

```bash
pnpm seed
```

Demo login: `demo@archie.app` / `password1234`

## Build

```bash
pnpm build
```

Binary output: `backend/archie`

## Deploy (Linux + systemd)

Use `./deploy.sh user@host` (see script for options). After deploy, set Application URL in PocketBase Admin (`/_/` > Settings > Application) and create a superuser if prompted.
