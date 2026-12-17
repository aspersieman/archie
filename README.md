<p align="center">
  <img src="frontend/public/banner.png" alt="Archie" width="720" />
</p>

<h1 align="center">Archie</h1>

<p align="center">
  <strong>Your cozy home screen for the links you use every day.</strong><br />
  A simple, self-hostable bookmark app built with the PocketVue stack (Nuxt 4 + PocketBase).
</p>

<p align="center">
  <img src="frontend/public/splash.png" alt="Archie preview" width="760" />
</p>

---

## What is Archie?

Archie is a lightweight “home screen” for your bookmarks. Add your favorite sites, open them with a tap, optionally monitor whether they’re up, and install it as a PWA on desktop or mobile.

## Features

- **Email/password sign in** with sessions that stay valid for a long time (via PocketBase auth)
- **Save links** (title + URL) and view them as app-like tiles on desktop and mobile
- **Tap/click to open** any saved link
- **Optional monitoring**: background checks every ~2 minutes with a status dot
  - Grey spinner = not checked yet
  - Pulsing green = up
  - Red = down
  - Plays a soft beep on desktop/mobile when a monitored link goes **up → down** (once per transition)
- **CRUD** for links (create, edit, delete, toggle monitoring)
- **Installable PWA** (manifest + service worker, install prompt on supported devices)
- **Single-binary deployment** (PocketBase serves the embedded Nuxt frontend)

## Tech stack

- **Frontend**: Nuxt 4, Vue 3, `@nuxt/ui`, Tailwind CSS, PocketBase JS SDK
- **Backend**: Go + PocketBase
- **Build**: pnpm workspace (`frontend/` + root scripts)

## Screenshots / assets

| Banner | Logo | Splash |
| --- | --- | --- |
| `frontend/public/banner.png` | `frontend/public/logo.png` | `frontend/public/splash.png` |

## Getting started (local development)

### Prerequisites

- **Node.js** (recent LTS recommended)
- **pnpm** (see `packageManager` in `package.json`)
- **Go** (see `backend/go.mod`)

### Install

From the repo root:

```bash
pnpm install
(cd frontend && pnpm install)
```

### Run (single command)

```bash
pnpm dev
```

- Frontend: `http://localhost:3000`
- PocketBase admin/API: `http://localhost:8090`

On first run, create a PocketBase superuser at `http://localhost:8090/_/`.

### Seed demo data (optional)

```bash
pnpm seed
```

Reset and reseed:

```bash
pnpm seed:reset
```

Demo login: `demo@archie.app` / `password1234`

## Build

Build the frontend and the Go binary:

```bash
pnpm build
```

- Built frontend assets are output into `backend/ui/dist` (served by PocketBase in production).
- Backend binary is written to `backend/archie`.

## Deploy (Linux + systemd)

This repo includes a helper script:

```bash
./deploy.sh user@host
```

Follow the prompts (domain, `FRONTEND_URL`, etc.). After deploying:

- Set the **Application URL** in PocketBase Admin: `/_/` → **Settings → Application**
- Create a superuser if prompted

## Configuration notes

- **Auth persistence**: handled by the PocketBase JS client auth store (default behavior). The app treats the session as valid when `pb.authStore.isValid` is true.
- **Monitoring**: the backend runs a cron job (every ~2 minutes) to check links marked for monitoring and updates `is_up`/`last_checked`.

## Project structure (high level)

```
.
├─ backend/        # PocketBase app (Go), migrations, routes, embed UI
├─ frontend/       # Nuxt app (UI, pages, composables)
├─ build.sh        # Multi-platform build helper
└─ deploy.sh       # SSH/systemd deploy helper
```

## License

ISC (see `package.json`).