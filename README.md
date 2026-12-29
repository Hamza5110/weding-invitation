# Wedding Invitation Studio

A no-code builder for Pakistani wedding invitations (Mehndi, Barat, Walima).
Fill the form, add guests, and send each guest a personal invitation link.

## Features

- 6-slide animated wedding card: envelope, cover, Mehndi, Barat, Walima, and contacts.
- Studio form to edit couple details, 3 functions, dates, venues, map links and contacts.
- Guest list with per-guest function selection, plus bulk CSV import.
- Personal guest links with copy and WhatsApp share buttons.
- Short links (`/i/<id>`) stored in Redis (Upstash or Vercel KV).
- Long links that carry the data in the URL hash, used as a fallback when the database is not set up.
- Background music, slide timings and an "Add to Calendar" (`.ics`) file on the card.
- Draft data saved in the browser with `localStorage`.

## Project structure

```
index.html          Studio (create page)
invite.html         Guest invitation card
create.js           Studio logic
script.js           Card logic (slides, music, calendar)
invite-data.js      Shared data, defaults, link encode/decode
create.css          Studio styles
styles.css          Card styles
assets/             Images, music, favicon
api/invite.js       Serverless API for short links
vercel.json         Clean URLs, `/create` redirect and `/i/:code` rewrite
.env.example        Example environment variables
```

## Run locally

The site is static. The short-link API (`api/invite.js`) is a Node serverless function that needs the environment variables below.

1. Copy `.env.example` to `.env` and fill in your database URL and token.
2. Start a local server that serves the static files and runs `api/invite.js` on `/api/invite`.
3. Open `http://127.0.0.1:3000/`.

Notes:
- Without the environment variables, `/api/invite` returns `503 storage_not_configured`. The studio then falls back to long links, and the card still works.
- On `localhost` and `127.0.0.1`, guest links always use the long form (`invite.html#d=...`). On any other host, the studio requests a short link first.

## Environment variables

Set one of these pairs (see `.env.example`):

| Variable | Description |
| --- | --- |
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` | Vercel KV (Upstash) REST URL and token |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST URL and token |

`KV_*` is checked first. Put the values in `.env` locally and in the Vercel project settings for deployment. Never commit `.env`.

## Short-link API

Base URL: `/api/invite`

- `POST /api/invite` with body `{ "payload": { "guest": { "name": "..." }, ... } }`
  - Returns `201 { "id": "abc123", "path": "/i/abc123" }`.
  - Allowed payload keys: `couple`, `guest`, `events`, `contacts`.
  - `guest.name` is required. Payload must be 12,000 characters or less.
- `GET /api/invite?id=abc123`
  - Returns the stored payload as JSON, or `404` if it does not exist.
  - Returns `400` for a bad id.

Links expire after 2 years. POST requests are limited to 60 per IP per hour.

## Deploy on Vercel

1. Import this repository in Vercel.
2. Create a KV/Upstash Redis database and connect it to the project (this sets the env vars).
3. Deploy. `vercel.json` handles clean URLs, `/create` → `/`, and `/i/:code` → `/invite.html`.

## Links

- Studio: `/`
- Card (short link): `/i/<code>`
- Card (long link): `/invite#d=<data>`
