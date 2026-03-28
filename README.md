# PotholeFix Pro

PotholeFix Pro is a Next.js 16 application for reporting, tracking, and managing pothole complaints. The current project combines a public reporting flow, authenticated user dashboards, MongoDB Atlas persistence, Gemini-powered AI features, and a separate admin operations portal.

## Overview

The app supports two main audiences:

- Citizens can submit pothole reports, get a tracking ID, and follow repair progress from public pages.
- Authenticated users and admins can access protected dashboards, review live records, and manage status updates.

## Current Features

- Public dashboard at `/public` with live stats, latest activity, and a citywide pothole map
- Public report flow at `/public/report` with photo upload, GPS capture, AI pothole analysis, complaint drafting, and tracking ID generation
- Public tracking page at `/public/track` for status timeline, repair progress, and update history
- Optional email notifications on report submission and resolution
- User authentication with NextAuth using credentials and optional Google or GitHub OAuth
- Protected user workspace at `/protected`, `/protected/map`, `/protected/analytics`, `/protected/potholes`, and `/protected/admin`
- Separate admin login flow at `/admin-login` and `/admin/dashboard`
- Gemini-backed in-app chatbot through `/api/chat`
- Gemini-powered pothole photo analysis through `/api/public/analyze-pothole`
- MongoDB Atlas-backed storage for users, potholes, complaints, updates, and admin audit logs

## Tech Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS v4
- shadcn/ui
- NextAuth
- MongoDB Atlas
- Gemini API

## Main Routes

| Route | Purpose |
| --- | --- |
| `/` | Landing page |
| `/public` | Public dashboard |
| `/public/report` | Public pothole submission flow |
| `/public/track` | Tracking page for complaint IDs |
| `/auth/login` | User sign in |
| `/auth/sign-up` | User registration |
| `/protected` | Protected dashboard home |
| `/protected/map` | Protected map view |
| `/protected/analytics` | Protected analytics view |
| `/protected/potholes` | Protected pothole list |
| `/protected/admin` | Session-based admin operations view |
| `/admin-login` | Admin portal login |
| `/admin/dashboard` | Token-backed admin dashboard |

## API Routes

| Route | Method | Notes |
| --- | --- | --- |
| `/api/auth/[...nextauth]` | `GET`, `POST` | NextAuth handler |
| `/api/auth/sign-up` | `POST` | Create a user account |
| `/api/auth/me` | `GET` | Return the signed-in user |
| `/api/admin/login` | `POST` | Admin login and bootstrap flow |
| `/api/potholes` | `GET` | List pothole reports |
| `/api/potholes` | `POST` | Create a pothole as a signed-in user |
| `/api/potholes/[id]` | `GET` | Load pothole details by id, ticket id, or complaint id |
| `/api/potholes/[id]` | `PATCH`, `DELETE` | Admin-authorized status updates and deletion |
| `/api/potholes/[id]/updates` | `GET`, `POST` | Read or add pothole updates |
| `/api/potholes/top-priority` | `GET` | Return highest-priority reports |
| `/api/public/submit-pothole` | `POST` | Public complaint submission |
| `/api/public/analyze-pothole` | `POST` | Gemini photo analysis |
| `/api/stats` | `GET` | Dashboard summary counts |
| `/api/chat` | `POST` | Gemini chatbot endpoint |

## Data Model

The current MongoDB Atlas collections are:

- `users`
- `admin_users`
- `potholes`
- `pothole_updates`
- `complaints`
- `admin_logs`

Pothole records are normalized in [`lib/potholes.ts`](./lib/potholes.ts) and support:

- Statuses: `reported`, `acknowledged`, `in_progress`, `resolved`
- Severities: `low`, `medium`, `high`, `critical`
- Tracking IDs such as `PHC-YYYYMMDD-XXXXXX`
- Public and signed-in submissions
- Complaint text, status history, priority scoring, and repair metadata

## Authentication

### User authentication

User sessions are handled by NextAuth in [`auth.ts`](./auth.ts).

Supported sign-in methods:

- Email and password
- Google OAuth if `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are configured
- GitHub OAuth if `GITHUB_ID` and `GITHUB_SECRET` are configured

### Admin authentication

The project also includes a separate admin token flow for the admin portal:

- `POST /api/admin/login` validates an admin user stored in MongoDB Atlas
- Successful login returns a signed admin token
- The admin dashboard stores that token in `localStorage` and sends it on admin write requests
- Admin mutations also accept an authenticated session if the signed-in user matches an active admin record

On localhost, the first admin account can be bootstrapped automatically when:

- `ADMIN_BOOTSTRAP_ENABLED` is not set to `false`
- no admin users exist yet
- the login uses `ADMIN_EMAIL` and `ADMIN_PASSWORD`

## AI Features

### Pothole image analysis

`/api/public/analyze-pothole` sends the uploaded road image to Gemini and returns structured analysis including:

- whether a pothole is visible
- severity
- size
- road type
- confidence
- estimated depth
- estimated repair cost
- short summary and evidence

### In-app chatbot

`/api/chat` uses Gemini with lightweight app-specific instructions and live pothole stats so the assistant can answer questions about:

- reporting flow
- status meanings
- navigation
- current dashboard context

## Environment Variables

Start from `.env.example` and fill in the values you need.

### Required

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `MONGODB_DATABASE_NAME` | Database name |
| `NEXTAUTH_URL` | Base URL for NextAuth |
| `NEXTAUTH_SECRET` | Secret for NextAuth sessions |

### Recommended

| Variable | Purpose |
| --- | --- |
| `AUTH_SESSION_SECRET` | Additional session secret fallback |
| `ADMIN_TOKEN_SECRET` | Secret used to sign admin tokens |
| `ADMIN_EMAIL` | Bootstrap admin email for localhost setup |
| `ADMIN_PASSWORD` | Bootstrap admin password for localhost setup |
| `ADMIN_FULL_NAME` | Bootstrap admin display name |

### Optional OAuth

| Variable | Purpose |
| --- | --- |
| `GOOGLE_CLIENT_ID` | Enable Google sign-in |
| `GOOGLE_CLIENT_SECRET` | Enable Google sign-in |
| `GITHUB_ID` | Enable GitHub sign-in |
| `GITHUB_SECRET` | Enable GitHub sign-in |

For local Google OAuth, add this exact redirect URI in Google Cloud Console:

```text
http://localhost:3000/api/auth/callback/google
```

### Optional Gemini configuration

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Enable chatbot and image analysis |
| `GEMINI_MODEL` | Override default chat model |
| `GEMINI_VISION_MODEL` | Override default vision model |

### Optional email notifications

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Enable delivery through Resend |
| `NOTIFICATION_FROM_EMAIL` | Verified sender used for report emails |

### Optional Atlas Data API fallback

If you are not using the direct MongoDB driver, the data layer can fall back to the Atlas Data API:

- `MONGODB_DATA_API_URL`
- `MONGODB_DATA_API_KEY`
- `MONGODB_DATA_SOURCE`

## Local Development

1. Install dependencies:

```bash
pnpm install
```

2. Create your local environment file:

```bash
cp .env.example .env.local
```

3. Fill in `.env.local` with your MongoDB, NextAuth, and optional Gemini or OAuth values.

4. Start the development server:

```bash
pnpm dev
```

5. Open `http://localhost:3000`.

## Notes

- Public photo uploads are validated as images and capped at 10 MB.
- The public submission flow stores complaint and pothole records together so the tracking page can resolve either the database id or the generated complaint id.
- The project currently uses MongoDB Atlas as the active data layer even though some older Supabase-era references may still exist in package history.

## Project Structure

```text
app/
  api/
    admin/
    auth/
    chat/
    potholes/
    public/
    stats/
  admin/
  admin-login/
  auth/
  protected/
  public/
components/
  auth-*.tsx
  admin-*.tsx
  enhanced-report-form.tsx
  pothole-map*.tsx
  report-page-shell.tsx
  ui/
lib/
  ai/
  atlas/
  services/
  admin-auth.ts
  admin-password.ts
  potholes.ts
auth.ts
proxy.ts
```

## Status Workflow

```text
Reported
  ->
Acknowledged
  ->
In Progress
  ->
Resolved
```

## License

MIT
