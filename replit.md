# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.
Also includes **BDX Hosting Server** — a Python + HTML web hosting control panel in `bdx-hosting/`.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## BDX Hosting Server (Python + HTML)

A full web hosting control panel located in `bdx-hosting/`.

### Stack
- **Language**: Python 3.11
- **Framework**: Flask 3
- **Database**: SQLite (via sqlite3)
- **Server**: Gunicorn (production)
- **Theme**: Red dark theme

### Admin Credentials
- Email: mehedi23145545@gmail.com
- Password: 8gcmic44
- Telegram: @proxaura

### Features
- Landing page with hosting packages
- User registration / login
- Admin panel (user management, server management, package assignment)
- File upload (ZIP) with auto requirements.txt install
- Main file selector + run command runner
- Per-user server creation with unique domains
- REST API with API key auth
- Telegram-based package purchase flow

### Key Files
- `bdx-hosting/app.py` — Main Flask application
- `bdx-hosting/templates/` — Jinja2 HTML templates
- `bdx-hosting/static/style.css` — Red dark theme CSS
- `bdx-hosting/requirements.txt` — Flask, Werkzeug, Gunicorn
- `bdx-hosting/Procfile` — Railway start command
- `bdx-hosting/railway.toml` — Railway configuration
- `bdx-hosting/nixpacks.toml` — Nixpacks build config

### Railway Deployment
1. Upload `bdx-hosting-railway.zip` (in project root) to Railway
2. Railway auto-detects Python via nixpacks.toml
3. Set env vars: `SECRET_KEY`, `BASE_DOMAIN` (your Railway domain)
4. App starts via Gunicorn on `$PORT`
5. Admin account auto-created on first boot

### API Endpoints
- `GET /api/status` — server status (public)
- `GET /api/server/<api_key>` — user server info (requires API key)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
