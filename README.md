# Resource Directory

A searchable public directory of local health practices and services, filled by a public survey and managed in an admin portal.

- **Public site:** a home page that lists active resources (cards or list, search, category filter, A–Z / Z–A sort, nearest or farthest from "My location", a new random order every day, 10 per page on the server) with a "Read more" drawer showing every survey answer; public survey forms at `/survey/[id]`; an offline page; installable as a PWA.
- **Admin portal** (`/admin`): dashboard with PostHog sessions and a category bar chart; survey builder with versioning and live preview; review and approve responses, which publishes them as resources; manage resources (edit, activate or inactivate, delete); manage admins with email invitations; in-app notifications; an audit log of admin actions.

**Stack:** Next.js 16 (App Router, TypeScript strict), PostgreSQL with Prisma 7, Auth.js (credentials), Nodemailer, PostHog, Tailwind CSS + shadcn/ui, Recharts, a Railway bucket for images, deployed to Railway by GitHub Actions.

**Demo sign-in** after seeding: `superadmin@example.com` (super admin) or `sarah.admin@example.com`, `david.admin@example.com`, `maria.admin@example.com` (admins), all with the seed password (see _Seed_ below).

## Local setup

```bash
nvm use                 # Node 22 (see .nvmrc)
cp .env.example .env    # then fill in real values
npm install             # also runs `prisma generate`
npm run db:up           # local Postgres via Docker
npm run db:setup        # apply migrations + seed: empty DB to working demo (safe to re-run)
npm run dev
```

Open http://localhost:3000 (public site) and http://localhost:3000/admin/login.

## Environment variables

Every variable is listed in `.env.example`. Locally they go in `.env` (git-ignored); on Railway they are set per environment on the app service.

| Variable                                                                            | Required              | What it is                                                                                                                                                                                                                                                                                                                 |
| ----------------------------------------------------------------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                                      | yes                   | PostgreSQL connection string. On Railway: `${{Postgres.DATABASE_URL}}` (private network).                                                                                                                                                                                                                                  |
| `AUTH_SECRET`                                                                       | yes                   | Signs session cookies. Generate with `openssl rand -base64 48`, different per environment.                                                                                                                                                                                                                                 |
| `AUTH_URL`                                                                          | yes                   | The site's own URL (e.g. `https://….up.railway.app`), used by Auth.js.                                                                                                                                                                                                                                                     |
| `APP_URL`                                                                           | yes                   | The site's URL used to build links in emails (invites, "Review response").                                                                                                                                                                                                                                                 |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`                     | for email             | Nodemailer SMTP settings. Without `SMTP_HOST` emails are printed to the server log instead. Railway's free and Hobby plans block outbound SMTP on ports 25, 465 and 587, so on Railway use a provider that offers port 2525 (for example Brevo or Mailtrap); the connection times out after 10 seconds instead of hanging. |
| `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`                               | for analytics         | PostHog public project key (`phc_…`) and ingestion host. Public by design; reaches the browser.                                                                                                                                                                                                                            |
| `POSTHOG_PERSONAL_API_KEY`, `POSTHOG_PROJECT_ID`                                    | for the sessions card | PostHog personal API key (`phx_…`, Query: Read) and project id. Server only.                                                                                                                                                                                                                                               |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | for images            | Railway bucket (S3-compatible) credentials, from the bucket's Credentials tab.                                                                                                                                                                                                                                             |
| `GEOCODER_URL`, `GEOCODER_USER_AGENT`                                               | yes                   | Nominatim base URL and a real User-Agent (Nominatim refuses placeholders).                                                                                                                                                                                                                                                 |
| `INVITE_EXPIRY_HOURS`                                                               | no                    | How long an invitation link works, 1–720 hours. Default 48.                                                                                                                                                                                                                                                                |
| `DIRECTORY_TIME_ZONE`                                                               | no                    | Time zone whose midnight starts the daily random order. Default `America/New_York`.                                                                                                                                                                                                                                        |
| `DAILY_SEED_SALT`                                                                   | no                    | Optional secret mixed into the daily order so it can't be predicted from the date.                                                                                                                                                                                                                                         |
| `APP_ENV`                                                                           | no                    | `development` or `test` shows a Development / Test badge in the site, admin, sign-in and invite headers. `production` or empty shows nothing. Set it per Railway environment.                                                                                                                                              |

## Scripts

| Script                                    | What it does                                                |
| ----------------------------------------- | ----------------------------------------------------------- |
| `dev` / `build` / `start`                 | Next.js                                                     |
| `lint` / `typecheck` / `test`             | ESLint, `tsc` (after `next typegen`), Vitest                |
| `db:up`                                   | Start Postgres from `docker-compose.yml`                    |
| `db:migrate` / `db:deploy` / `db:seed`    | Prisma migrate dev / migrate deploy / seed                  |
| `db:setup`                                | Migrate deploy, then seed (one-command demo)                |
| `db:rebuild-resources`                    | Rebuild every resource's card text from its answers         |
| `db:reset`                                | Drop, re-apply all migrations, then seed                    |
| `db:status` / `db:generate` / `db:studio` | Migration status / regenerate Prisma client / Prisma Studio |
| `format` / `format:check`                 | Prettier write / check                                      |

**Migrations.** Change `prisma/schema.prisma`, then `npm run db:migrate -- --name <what_changed>` creates and applies a migration locally. Deployed databases only ever run `npm run db:deploy` (`prisma migrate deploy`), which the deploy workflows do automatically.

**Seed.** `npm run db:seed` (or `db:setup` on an empty database). To seed a Railway database from your machine: `DATABASE_URL="<that environment's public database URL>" npm run db:seed`. Safe to re-run.

**Tests.** `npm test` runs the Vitest unit tests in `tests/` (validators, survey answers and builder rules, card text, daily order and distance, open/closed hours, dashboard filters, invite rules, email templates, audit labels). CI runs them on every pull request and before every deploy.

**CI/CD.** See _Branches and CI/CD_ below: open a pull request (checks run), merge into `dev` to deploy the development environment, then a pull request from `dev` into `test` to deploy the test environment.

Commit messages follow Conventional Commits: checked locally by a husky `commit-msg` hook (installed by `npm install`) and again in CI.

## Code rules

Enforced by ESLint as errors, so CI fails on any of them:

- TypeScript `strict: true`; no `any` (`@typescript-eslint/no-explicit-any`).
- No `@ts-ignore` / `@ts-nocheck`; `@ts-expect-error` only with a reason.
- kebab-case file and folder names (`eslint-plugin-check-file`); App Router folders may also use `(group)`, `[param]`, `[...catchAll]`.
- camelCase identifiers; PascalCase allowed for components and types, UPPER_CASE for constants.
- Prettier owns formatting (`eslint-config-prettier` turns off clashing ESLint rules).
- Styling is Tailwind utility classes only. The only CSS file is `src/app/globals.css` (Tailwind + shadcn/ui theme).

## Libraries and why

| Library                                                                        | Why                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tailwind CSS + shadcn/ui                                                       | The whole UI kit. shadcn copies components into `src/components/ui`, so we own the code and add no runtime UI framework.                                                                                                                                 |
| Recharts                                                                       | Dashboard bar chart only. No other charting or UI libraries.                                                                                                                                                                                             |
| `posthog-js`                                                                   | PostHog's browser SDK for page views, sessions and the category event on the public site. The dashboard calls PostHog's query API with plain `fetch`, so there is no server SDK.                                                                         |
| Zod                                                                            | One schema validates untrusted input (forms, API bodies, query params, env) at runtime **and** gives the TypeScript type via `z.infer`, so client and server share one source of truth in `src/validators/`. TypeScript alone checks nothing at runtime. |
| Prisma                                                                         | Typed DB access and migrations.                                                                                                                                                                                                                          |
| Vitest                                                                         | Test runner: fast, native ESM + TypeScript, Jest-compatible API, no Babel setup.                                                                                                                                                                         |
| `@node-rs/argon2`                                                              | Admin password hashing. Argon2id is the OWASP-recommended algorithm; this package ships prebuilt binaries, so no `node-gyp` build on CI or Railway.                                                                                                      |
| Auth.js (NextAuth v5)                                                          | Admin sign-in with email and password (Credentials provider, JWT session cookie). Pinned to `5.0.0-beta.32`, the release that supports Next 16.                                                                                                          |
| Prettier, ESLint, commitlint, husky                                            | Formatting, code rules, commit message rules, local Git hook.                                                                                                                                                                                            |
| `@prisma/adapter-pg`                                                           | Prisma 7's driver adapter for PostgreSQL (Prisma 7 connects through an adapter instead of its own engine).                                                                                                                                               |
| `nodemailer`                                                                   | Sending invitation and notification emails over SMTP, as the brief requires.                                                                                                                                                                             |
| `@aws-sdk/client-s3`                                                           | Talks to the Railway bucket, which is S3-compatible. Only the S3 client package, not the whole AWS SDK.                                                                                                                                                  |
| `@base-ui/react`, `class-variance-authority`, `tw-animate-css`, `lucide-react` | What shadcn/ui components are built on: unstyled accessible primitives, variant classes, Tailwind animations, and the icon set. They come with shadcn, not as a separate UI library.                                                                     |
| `server-only`                                                                  | Makes the build fail if server code (database, secrets) is ever imported into a browser bundle.                                                                                                                                                          |
| `tsx`, `dotenv`                                                                | Run the TypeScript seed and maintenance scripts, and load `.env` for Prisma's config.                                                                                                                                                                    |

## Architecture decisions and assumptions

Where each required decision is explained:

| Decision               | Short answer                                                                               | Details below             |
| ---------------------- | ------------------------------------------------------------------------------------------ | ------------------------- |
| Daily random order     | md5 of the resource id plus today's date as a seed; stable all day, new order at midnight  | _Public home page_        |
| Geocoding and distance | OpenStreetMap Nominatim at approval time; Haversine distance on the server, before paging  | _Geocoding_, _Distance_   |
| Analytics source       | Category chart from our own events table, sessions card from the PostHog API (server only) | _Analytics and dashboard_ |
| Image storage          | Private Railway bucket (S3-compatible), uploaded when picked, served through `/api/files`  | _Image storage_           |
| Survey versioning      | Each publish freezes a JSON snapshot; responses point at the version they answered         | _Survey versioning_       |

**Assumptions:** one survey feeds the directory at a time (the card mapping is per survey); categories come from the survey's category options; distances are in miles; all sample data is fictional; one Railway instance per environment (the rate limiter is in memory).

**Survey versioning.** Every publish writes a `SurveyVersion` row holding a frozen JSON snapshot of the fields (with options). Each `SurveyResponse` stores its `answers` keyed by the field's stable `key` and points at the `versionId` it was submitted against. The "Read more" view renders a response from that snapshot, not from the live `SurveyField` rows, so editing, reordering or deleting fields later never corrupts or relabels old responses.

**Search.** `Resource.searchText` is a lowercased copy of the searchable text, written whenever a resource changes, with a `pg_trgm` GIN index so `ILIKE '%term%'` stays indexed. The init migration creates the `pg_trgm` extension.

**Every resource comes from a response.** `Resource.sourceResponseId` is required, because "Read more" renders the response's `answers` against its `SurveyVersion`. The seed creates sample resources as approved responses, the same path real submissions take. A response that has a live resource cannot be deleted.

**Editing a resource.** The edit form writes to the source response's `answers`, then rebuilds `displayData` and `searchText` from them through the survey's `cardMapping`. The answers are the single source of truth, so the card and "Read more" always agree.

**Deleting a survey.** Deleting a survey sets `archivedAt` instead of removing the row. Archived surveys are hidden from the builder and their public URL, while their responses and live resources stay intact.

**Answers.** `SurveyResponse.answers` maps each field key to `{ value?, other?, na? }`: `value` is the text, the option value, the option values for multi-select, or `true` for the terms checkbox. `other` holds "Other (please specify)" text and `na: true` means N/A. Field keys are camelCase (`practiceName`) to match the project's naming rule.

**Card mapping.** In the builder, each field has an optional **display role** ("Show on the home-page card as"). On save, the roles are stored together as `Survey.cardMapping` (`{ role: fieldKey }`, or a list of keys for description and address). `buildResourceFields` (`src/server/services/resource-display.ts`) resolves it into `Resource.displayData`, `name` and `searchText` on approval and on edit. A field with no role, and every other answer, appears only in "Read more".

| Role                      | Seeded field(s)                                                | Notes                                        |
| ------------------------- | -------------------------------------------------------------- | -------------------------------------------- |
| Card title                | `practiceName`                                                 | Falls back to the subtitle, then "Untitled"  |
| Subtitle (title fallback) | `providerName`                                                 |                                              |
| Category badge            | `category`                                                     | Option labels become badges                  |
| Description               | `specialty` + `additionalInfo`                                 | Several fields allowed, joined in form order |
| Address                   | `streetAddress`, `city`, `state`, `zipCode`                    | Several fields allowed, joined in form order |
| Phone                     | `phone`                                                        |                                              |
| Website                   | `website`                                                      |                                              |
| Hours                     | `hoursStartDay`–`hoursEndDay`, `hoursStartTime`–`hoursEndTime` | Four roles: start/end day, start/end time    |
| Hours: time zone          | `timeZone`                                                     | Used for "Open now / Closed"                 |
| Age range                 | `ageRange`                                                     |                                              |
| Average wait              | `averageWait`                                                  |                                              |
| Image                     | `image`                                                        | Image fields only; default image when empty  |

Every other role holds one field. Section headings and the terms field can't have a role. The server rejects a draft that breaks these rules.

**Read more mapping.** "Read more" needs no mapping: it shows **every** answer (including the card fields), in form order, grouped under the survey's own `SECTION_HEADING` fields, from the version the response answered (`getResourceDetails` in `src/server/directory/resources.ts`). Fields an admin adds later appear without a code change.

| Section (seeded heading)          | Shows                                                                                                                            |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Practice and Provider Information | practice and provider name, gender, all categories, all specialties, address, phone, website, hours, time zone, age range, image |
| New Patients and Appointments     | accepting new patients, online scheduling, new-patient availability, same-day appointments, average wait                         |
| Insurance                         | accepted insurance plans                                                                                                         |
| Languages                         | languages spoken                                                                                                                 |
| Services and Capabilities         | services offered and capabilities                                                                                                |
| Additional Information            | anything else the practice added                                                                                                 |

Rules: empty and N/A answers both show as "Not provided"; "Other (please specify)" shows the typed text; the image shows the uploaded photo or the default image; the terms checkbox is left out; fields before the first heading go in an untitled section.

**Seed.** `npm run db:setup` runs on an empty database. It creates one super admin and three admins from `prisma/seed/data/admins.ts` (password `Admin@12345`, stored as an Argon2id hash), the 5 categories, the Appendix A survey (published as version 1, with 7 section headings and 28 answer fields; item 28's terms text lives in `Survey.termsText`), 12 approved sample resources with coordinates filled in, and 2 pending responses to try the approval flow. All data is fictional. Every write is an upsert that never overwrites, so re-seeding is safe and keeps admin edits.

**Field types.** The `FieldType` enum matches brief 4.6. `SECTION_HEADING` fields group the form and the "Read more" view into the Appendix A sections. `TERMS` shows `Survey.termsText` and stores the required "I agree" checkbox.

**Survey builder.** `/admin/survey` lists surveys (create, edit, duplicate, publish or unpublish, delete). `/admin/survey/[id]` edits the title, intro, closing message, terms text and fields, with a live preview next to the editor (a toggle on small screens). Fields are reordered with up and down buttons. Drag and drop is not built.

- The editor keeps the whole draft in the browser and **Save** sends it to one server action (`src/server/surveys/actions.ts`). The server validates it again with Zod (`src/validators/survey.ts`): unique camelCase keys, options for choice fields, valid regex patterns, min not above max, display role rules, and terms text when there is a terms field. Settings that don't fit a type (for example options on a text field) are dropped.
- Saving replaces the survey's field rows in one transaction. That is safe because responses read their version snapshot, never the live rows.
- A field's key is set from its question until the first save, then fixed, because answers are stored by key. Option values work the same way.
- **Publish** freezes the saved fields into a new `SurveyVersion`. The public form at `/survey/[id]` always renders the latest version, so draft edits never show until published. The title, intro, closing message and terms text are read live from the survey, so they change as soon as you save.
- Image rules are fixed by the brief (PNG, JPG or WEBP, up to 2 MB) and set by the server, not the admin.

**Public survey form.** `/survey/[id]` renders the latest published version of a survey (a friendly message for unpublished or unknown ones). Every field is drawn from its stored definition by `src/components/survey-form/`; nothing is hardcoded. It supports required and optional fields, "Other (please specify)" with a text box, N/A as a choice or as a "Not applicable" checkbox, a live word counter, an hour / minute / AM-PM time picker (stored as 24-hour `HH:MM`), and the terms checkbox. The builder's live preview uses the same component and checks answers without sending them.

- **One validator for both sides.** `answersSchema(fields)` in `src/validators/answers.ts` builds a Zod schema from the field definitions. The browser runs it before sending; the server action (`src/server/surveys/submit.ts`) runs it again on the raw request, so bypassing the browser gets the same checks. It also rejects unknown keys and wrong shapes, and stores answers trimmed with empty ones dropped.
- **On success** the response is saved as `PENDING` with the version it was answered against, and the form shows the survey's closing message.
- **Spam protection: both a honeypot and a rate limit.** A hidden `homepage` field that people never see; if it is filled in, the server answers "ok" and stores nothing, so bots learn nothing. Plus at most 10 submissions per IP in 10 minutes. The IP is the last `x-forwarded-for` entry, the one Railway's proxy adds, so a visitor can't dodge the limit by sending their own header. The limiter is in memory (`src/server/security/rate-limit.ts`): per process and reset on restart, which is fine for one instance.

**Image storage.** Images go to a private Railway bucket (S3-compatible, via `@aws-sdk/client-s3`; client in `src/server/storage/s3.ts`, functions in `src/server/storage/images.ts`) under `images/<uuid>.png|jpg|webp`. Set `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` from the bucket's Credentials tab.

- **Upload first, submit later.** Picking a file in the form (`src/components/survey-form/image-upload.tsx`) uploads it right away to `POST /api/uploads`, which checks the size (2 MB) and the real type from the file's first bytes, stores it under a random name and returns that name. The form shows a preview and keeps the name as the image field's answer; Submit is disabled while an upload is running.
- **Remove** calls `DELETE /api/uploads/<name>`, which deletes the file from the bucket so a new one can be uploaded. It refuses images that a submitted response already uses, so nobody can delete a published resource's photo.
- **On submit** the server checks that the named image really exists in the bucket and isn't used by another response, then saves the name in `SurveyResponse.imagePath` and in the answers. The image URL is always `/api/files/<name>`, which reads the object from the bucket and serves it with a long cache header; storing the name instead of a full URL keeps the data valid if the domain changes.
- **Admin edit** uses the same control. Replacing or removing the image deletes the old file once the change is saved.
- Both upload endpoints are rate limited per IP (20 per 10 minutes). Images uploaded but never submitted stay in the bucket (see the `shortcut:` note in `src/app/api/uploads/route.ts`).

**Reviewing responses.** `/admin/survey/responses` lists responses with server-side pagination (10 per page), a status filter and a search over the text of every answer (Prisma loads the matching responses' answers and filters them in code; fine for the expected volume, and it keeps raw SQL out of the app). The detail page renders a response from the `SurveyVersion` it was submitted against, grouped by its section headings, so later survey edits never change how an old response reads. Approve and Reject take an optional note and record the reviewer and time. Only `PENDING` responses can be reviewed; a rejected response can't be approved later.

**Approving** (`src/server/responses/actions.ts`):

1. Build the card text (`buildResourceFields`) from the response's version and the survey's card mapping.
2. Geocode the address. This runs before the transaction, so a slow network call never holds database locks.
3. In one transaction: switch the response from `PENDING` to `APPROVED` (an `updateMany` that only matches a pending response), then create the `Resource` with its display data, search text, coordinates, the link to its source response and its categories (`connectOrCreate` by name, so a new category option in the survey just works).

Double approval is blocked twice over: only one request can flip a response out of `PENDING` (the other sees zero rows updated and gets "already reviewed"), and `Resource.sourceResponseId` is unique.

**Public home page.** `/` lists active resources, 10 per page. Search (name, categories, address), the category filter, the sort and the visitor's location all live in the URL and run on the server in `listResources` (`src/server/directory/resources.ts`). Prisma finds the matching active resources (id, name and coordinates only); the code sorts them (daily hash, name or distance, always ending with the id), slices out the requested page, and Prisma then loads the full data for those 10. So paging always applies to the final, filtered order. Prisma can't order by a hash or by a per-visitor distance, which is why the sort runs in code; reading the light list of matches is fine up to a few thousand resources, and past that the ordering would move back into SQL. The page and the public API share that function, and every query in it filters on `isActive: true`, so an inactive resource is never returned by any public page or API.

- **Daily random order (the default).** Each resource's position for the day is the md5 hash of its id plus a seed, where the seed is today's date in the directory's time zone (`DIRECTORY_TIME_ZONE`, default `America/New_York`) plus an optional `DAILY_SEED_SALT`. Results are ordered by that hash, then by id. Because the hash depends only on the id and the date, every request that day gets exactly the same order, so `LIMIT/OFFSET` paging never shows a resource twice or skips one. At midnight the seed changes and so does the whole order, so the same card isn't always first. No state is stored: the order is recomputed from the date. Within a day, the order only shifts if a resource is added, removed or inactivated. Tested by paging through every result and comparing with tomorrow's seed.
- **Sort** also offers Name A–Z and Z–A. Every order ends with the id, so ties can't break paging either.
- **My location.** The browser's geolocation is sent to the server as `lat`/`lng` in the URL, rounded to 3 decimals (about 100 m), enough to sort by distance without putting an exact position in the URL. The server computes each distance (Haversine, below) and sorts Nearest first or Farthest first. If permission is denied, unavailable or slow, the page says so and everything else keeps working.
- **Cards and list view.** Each result shows its name, categories, short description, address, phone, website, hours, open or closed now, ages served, average wait, distance (with a location) and image (a default image when none was uploaded). The Cards/List choice is kept in a `directory-view` cookie, so the server renders the right layout on the next visit with no flash.
- **Open now / Closed** is computed on each request from the hours (start and end day, start and end time) and the practice's **time zone** answer, mapped with the "Hours: time zone" display role. Day ranges may wrap (Friday to Monday) and hours may run past midnight. When the hours are missing or invalid, no status is shown.
- **Read more** opens a side drawer that loads `GET /api/public/resources/:id`: every answer, grouped under the survey's own section headings, from the version the practice answered. Fields an admin adds later appear without a code change. Empty and N/A answers both show as "Not provided", here and on the cards. The terms checkbox is left out.
- **Public API:** `GET /api/public/resources?q=&category=&sort=daily|az|za|near|far&lat=&lng=&page=` returns `{ items, total, page, pageSize }`; invalid parameters fall back to defaults. `GET /api/public/resources/:id` returns the Read more data, or 404 for unknown and inactive resources. Neither is cached.
- **Analytics:** choosing a category in the filter calls `trackCategory` (`src/lib/analytics.ts`), which sends `category_selected` to PostHog and to our own events table. See _Analytics and dashboard_ below.
- **Rebuilding card text.** Card text is stored on each resource when it's approved or edited. After changing how it is built, run `npm run db:rebuild-resources` to rebuild every resource from its stored answers.

**Managing resources.** `/admin/resources` lists every resource, 10 per page, with search (name, categories and address, through the lowercased `searchText` column and its trigram index), a category filter and an active/inactive filter. Each row can be edited, inactivated or activated, or deleted after a confirmation.

- **Edit** (`/admin/resources/[id]`) shows the same form people filled in, drawn from the response's own survey version and pre-filled with its answers, with the same validation on both sides. Saving writes the answers back to the source response and rebuilds the card (`displayData`, `name`, `searchText`, categories) from them, so the card and "Read more" always agree. The location is looked up again only if the address changed or the last lookup failed. A new image replaces the old one, and the old file is deleted.
- **Inactivate** hides a resource from the home page but keeps it in the admin. **Delete** removes the resource; the approved response stays as the record of what was submitted.
- **Changes show up on the home page at once.** Every change (approve, edit, activate, inactivate, delete) calls `invalidateResources()` in `src/server/resources/cache.ts`, which expires the `resources` cache tag with `updateTag` and revalidates `/`. Home page queries that use `"use cache"` must tag themselves with `cacheTag(RESOURCES_TAG)`; then the next request after a change reads fresh data instead of a cached copy.

**Geocoding.** Addresses become coordinates at approval time with OpenStreetMap Nominatim (`src/server/geocoding/geocode.ts`, free, no key; set `GEOCODER_USER_AGENT` to a real contact, because Nominatim answers 403 to placeholders). One request per approval fits Nominatim's 1 request/second policy. **If geocoding fails** (address not found, service down, or slower than 10 seconds), the response is still approved and the resource is stored with no coordinates. It is marked "No distance" in the admin, still appears on the home page and in search and category filters, and is listed after all resources that have a distance (in both Nearest and Farthest order) without showing one. Failures are logged with their HTTP status.

**Distance (Haversine).** Distance between the visitor (`lat1, lon1`) and a resource (`lat2, lon2`) is the great-circle distance on a sphere with the Earth's mean radius R = 3,958.8 miles:

```
a = sin²((lat2 − lat1) / 2) + cos(lat1) · cos(lat2) · sin²((lon2 − lon1) / 2)
d = 2 · R · asin(√a)
```

with angles in radians. It is accurate to about 0.5% (the Earth is not a perfect sphere), which is plenty for "nearest clinic". It runs on the server (`distanceMiles` in `src/lib/directory.ts`), before paging, so sorting by distance covers every result, not just one page. Resources without coordinates sort last.

**Audit log** (`/admin/logs`, super admins only, permission `viewAuditLog`).

- Every admin action writes one `AuditLog` row through `logAction()` (`src/server/audit/log.ts`): sign-in and sign-out (Auth.js events), inviting, updating and deleting admins, accepting an invitation, creating, editing, publishing, unpublishing, duplicating and deleting surveys, approving and rejecting responses, and editing, activating, inactivating and deleting resources.
- Each row stores who (admin id plus a copy of their name and email, so the entry still says who it was after that admin is deleted), the action (`AuditAction` enum), a readable summary such as `Updated Jack (jack@…): role Admin → Super admin`, the target type and id, and the time.
- The row is written after the change succeeds. If writing the log fails, the error is logged on the server, but the change the admin made is not reported as failed.
- The page lists entries from newest to oldest, 20 per page, with filters for action and admin, applied on the server and kept in the URL. Indexes on `createdAt`, `(adminId, createdAt)` and `(action, createdAt)` keep this fast.
- `shortcut:` nothing is ever pruned. Add a retention job (for example, delete rows older than a year) if the table grows large.

**Analytics and dashboard** (`/admin/dashboard`, every admin).

- **PostHog on the public site.** `PostHogInit` (`src/components/analytics/posthog-init.tsx`) sits in the public layout only, so admin pages aren't tracked. It starts `posthog-js` with the public project key (`NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`) and records a page view on every navigation; PostHog groups them into sessions itself. Without a key it does nothing.
- **Category event.** Picking a category in the home page filter sends `category_selected` (`{ category, source: "filter" }`) to PostHog, and also posts the category name to `POST /api/events`. That route accepts only names of real categories, is rate limited (60 a minute per IP) and stores one `AnalyticsEvent` row (`name`, `category`, `createdAt`).
- **Where the dashboard reads from: both, for different reasons.**
  - **Category chart: our own `AnalyticsEvent` table.** Filtering by year, month or day is one indexed Prisma `groupBy` on `createdAt`, it needs no private key, it works when PostHog is down or blocked by an ad blocker in the admin's browser, and it can list categories nobody used (count 0), which PostHog can't, since it only knows events that happened. Ad blockers can also stop the visitor's PostHog event; our own request to the same site is blocked much less often.
  - **Website sessions card: the PostHog query API**, because sessions are what PostHog measures and we don't track them ourselves. `countSessions` (`src/server/analytics/posthog.ts`) runs a HogQL query (`count(DISTINCT $session_id)` in the selected dates) on the server with `POSTHOG_PERSONAL_API_KEY` and `POSTHOG_PROJECT_ID`. Those variables have no `NEXT_PUBLIC_` prefix and the file is `server-only`, so the private key never reaches the browser. The query goes to the app host (`us.posthog.com`), derived from the ingestion host.
- **When PostHog is not reachable** (no key, bad key, error or slower than 8 seconds) the sessions card shows "—" and "PostHog is unavailable right now", and the error is logged. The card loads in its own `Suspense`, so a slow PostHog never holds up the rest of the dashboard.
- **Filters:** Year, Month (with a year) or a single Date, kept in the URL and applied as soon as they change. If a date is set it wins over year and month; with none it shows all time. Invalid values are ignored (`parseFilters`/`dateRange` in `src/validators/dashboard.ts`). Days run midnight to midnight UTC, the same as PostHog's timestamps.
- **The page:** stat cards for website sessions (in the selected dates), total resources (with how many are active), pending responses and total admins (current totals); then a horizontal Recharts bar chart of every category, most used at the top, with "Most used" and "Least used" called out and a "Show as a table" view for screen readers and exact numbers.

**Admins and invitations** (`/admin/admins`, super admins only; `src/server/admins/actions.ts`).

- **Invite:** enter an email and role. The server creates a random 32-byte token, stores only its SHA-256 hash with the role, an expiry (`INVITE_EXPIRY_HOURS`, default 48 hours) and who invited, and emails the link `/invite/<token>`. Email lives in `src/server/email/`: `mailer.ts` is the Nodemailer transport (`sendEmail`), `templates/` builds each email's subject, HTML and plain text from one shared layout (user-supplied names are HTML-escaped), and `emails.ts` has one send function per email (`sendAdminInvitation`, `sendAdminJoined`) that the actions call. If the email can't be sent, the invitation is deleted again and the admin sees an error. Without `SMTP_HOST`, emails are printed to the server log instead.
- **Accept** (`/invite/<token>`, public): the page says whether the link is valid, expired, already used or unknown. The invitee picks a name and a password (at least 8 characters, hashed with Argon2id). In one transaction the invitation is marked used (only if it is still unused and unexpired, so a link works once), the admin is created, and every other active admin gets an in-app notification. They are also emailed; a failed email doesn't undo the new account.
- **Edit** name, role and status at `/admin/admins/<id>`. A disabled admin is signed out on their next request.
- **Delete** asks for confirmation. Responses the admin reviewed keep their review without the reviewer's name, and invitations they sent keep `invitedById` empty.
- **Rules, checked on the server** (`blockedChange` in `src/validators/admins.ts`): super admins can't be disabled, changed to Admin or deleted, so there is always someone who can manage admins; promoting someone to super admin is therefore final. Nobody can disable or delete their own account. The update or delete only goes through if the admin's role is still the one that was checked, so a promotion happening at the same moment can't slip past the rule.
- **Access is re-checked on every request.** Every admin page and action calls `requireAdmin()`, which loads the admin from the database and only accepts `ACTIVE` ones, so a disabled or deleted admin is sent to the login page on their next click, even with a valid session cookie.
- **New survey responses** also notify admins: when someone submits a survey, every active admin gets an in-app notification (`New response to "<survey>": <title>`) in the same transaction as the response, plus an email with a "Review response" link. Both events use `notifyAdmins` and `emailAdmins` in `src/server/notifications/notify.ts`. Emails are sent with Next.js `after()`, once the visitor already has their answer, so a slow mail server doesn't slow down submitting; a failed email is logged and the in-app notification stays.
- **Notification bell:** unread count, the latest 10, "Mark as read" per item and "Mark all as read". Admins can only mark their own notifications.

## Authentication and access control

Admins sign in at `/admin/login` with email and password. Passwords are hashed with Argon2id. Sign-in is refused for any admin whose status is not `ACTIVE`, and the error message does not say whether the email exists. Unknown emails are checked against a dummy hash, so response time doesn't reveal it either.

**Three layers protect `/admin` and `/api/admin`:**

1. `src/proxy.ts` redirects to the login page (or answers 401 for `/api/admin/*`) when no session cookie is present. It only checks that the cookie exists, so it never grants access by itself.
2. The admin layout (`src/app/admin/(protected)/layout.tsx`) re-checks the session on the server before rendering the shell.
3. Every admin page, API route and server action calls `requireAdmin(permission)` or `withAdminApi(permission, handler)` from `src/server/auth/session.ts`. This is the check that matters. It loads the admin from the database on every request, so a disabled or deleted admin loses access immediately, even with a valid cookie.

**Roles and permissions.** `src/config/roles.ts` maps each permission to the roles that hold it. Code checks permissions, never role names. `SUPER_ADMIN` has every permission; `ADMIN` has every permission except `manageAdmins`. The sidebar hides links the admin can't use, and the page itself answers with the forbidden page (`forbidden()`, enabled by `experimental.authInterrupts`).

Verified against a production build: anonymous requests to every admin page redirect to login; `GET`/`POST /api/admin/me` return 401 both with no cookie and with a forged cookie that gets past the proxy; a disabled admin can't sign in, and an admin disabled mid-session gets 401 on the next request.

## Progressive Web App

- **Manifest** (`src/app/manifest.ts`, served at `/manifest.webmanifest`): name, short name, `start_url: "/"`, `display: "standalone"`, theme colour `#171717`, white background, and icons at 192 and 512px in both `any` and `maskable` versions (`public/icons/`; maskable ones keep the logo inside the 80% safe zone). `public/icons/icon.svg` is the source; the PNGs were rendered from it with `sharp`.
- **iOS:** `src/app/apple-icon.png` (180px, no transparency) becomes the `apple-touch-icon`, and `appleWebApp` metadata in the root layout makes "Add to Home Screen" open full screen under the name "Resources".
- **Service worker** (`public/sw.js`, registered in production only by `src/components/pwa/service-worker.tsx`, so development always gets fresh files). `/sw.js` is sent with `Cache-Control: no-store`, so updates reach people on their next visit.
  - **Static assets** (`/_next/static/*`, which have content hashes in their names, plus `/icons` and `/images`): cache first.
  - **Public pages:** network first, so people always get fresh listings; the last 30 pages opened are kept as an offline fallback.
  - **Never cached:** everything under `/admin`, `/api` (admin and public data, uploads, auth) and `/invite`. Non-GET requests and other sites pass straight through.
  - **Offline page:** `/offline` and the CSS/JS it needs are cached when the service worker installs. When a page can't load and there's no saved copy, the browser is sent to `/offline?from=<page>`; "Try again" goes back to that page. (A redirect rather than showing the offline HTML under the original URL, because Next.js would treat that as a different page and show a 404.)
  - Bump `VERSION` in `sw.js` when the caching rules change; old caches are deleted when the new worker activates.
- **Install App button** in the public header (`src/components/pwa/install-button.tsx`): appears only when the browser fires `beforeinstallprompt` (Chrome, Edge, Android), opens the browser's install dialog, then hides. Safari has no such prompt, so on iOS people use Share > Add to Home Screen.
- **Checked** against a production build (`npm run build && npm start`): Lighthouse 11's PWA audit scores 100 (installable manifest, maskable icon, themed address bar, splash screen, viewport, content width; Lighthouse 12 removed the PWA category, so version 11 was used), Chrome reports no installability errors, and with the server stopped a visited public page still opens from cache while admin and unvisited pages show the offline page. Service workers need HTTPS, which Railway provides (and `localhost` is allowed).

## Security

Checked item by item, and tested over HTTP against the running app (results in brackets).

- **Hashed passwords.** Admin passwords are hashed with Argon2id (`@node-rs/argon2`) at seed time and when an invite is accepted; plain passwords are never stored or logged. Invite tokens are 32 random bytes and only their SHA-256 hash is stored, so a database leak gives no usable links.
- **CSRF-safe auth.** Sign-in goes through Auth.js, which requires its CSRF token on every POST (a sign-in without it is refused with `MissingCSRF`). The session is a signed JWT in an `HttpOnly`, `SameSite=Lax` cookie (`Secure` over HTTPS), so other sites can't read it or send it with cross-site POSTs. Every admin change is a server action, and Next.js refuses server actions whose `Origin` doesn't match the host (a valid session plus `Origin: https://evil.example` got "Invalid Server Actions request"). After login, the redirect target must start with `/admin/`, so the login page can't be used as an open redirect.
- **Server-side authorization on every admin route.** See _Authentication and access control_ above: each of the 10 admin pages, every admin server action and `/api/admin/*` calls `requireAdmin(permission)` / `withAdminApi`, which loads the admin from the database on every request. (Server action with a forged session cookie: redirected to login before it ran; `/api/admin/me` with no or forged cookie: 401.)
- **Input validation everywhere.** Every form, server action, API body and query string is parsed with Zod schemas in `src/validators/` on the server; the browser uses the same schemas only for quick feedback. Survey answers are checked against the field definitions of the survey version they belong to. IDs from the URL go to Prisma as plain values, there is no raw SQL with user input, and React escapes all output (no `dangerouslySetInnerHTML`); emails escape every value they include.
- **Safe uploads.** At most 2 MB; the type is read from the file's first bytes (PNG, JPG or WEBP only), not from its name or the browser's claim, so SVG and renamed HTML are refused. Files get random UUID names, live in a private bucket and are served by our own route with the detected `Content-Type` and `X-Content-Type-Options: nosniff`. Image names are checked against a strict pattern before any bucket call, so path tricks return 404. An image a submitted response uses can't be deleted through the public API. (HTML renamed to `.png`: 400. SVG: 400. `../` paths: 404.)
- **Rate limits on public endpoints** (per IP, `src/server/security/rate-limit.ts`):

  | Endpoint                                  | Limit                                         |
  | ----------------------------------------- | --------------------------------------------- |
  | Admin sign-in (form and Auth.js endpoint) | 10 per 15 min per IP, 20 per 15 min per email |
  | Accept invitation                         | 10 per 15 min                                 |
  | Survey submit                             | 10 per 10 min, plus a honeypot field          |
  | Image upload and remove                   | 20 per 10 min                                 |
  | Category events (`POST /api/events`)      | 60 per min                                    |
  | Public resources API (list and details)   | 60 per min                                    |
  | Image files (`/api/files`)                | 300 per min                                   |

  Sign-in is limited before the slow password check, and the per-email limit is loose enough that one IP can't lock a real admin out. (12 wrong passwords: the 11th and 12th were refused as rate limited. 62 API calls in a minute: the last 2 got 429.) The limiter is in memory, which is fine for one Railway instance; see its `shortcut:` note.

- **No secrets in the repo.** `.env*` is gitignored except `.env.example`, which holds placeholders only; Git history was scanned for keys and has none. CI and Railway read secrets from GitHub secrets and Railway variables. Only `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST` reach the browser (PostHog's public project key, meant to be public); the PostHog personal key, S3 keys, SMTP password, database URL and `AUTH_SECRET` are read only in server code.

## Responsive design

Tested widths: **300, 360, 768, 1024, 1440, 1920 and 3000px**, plus 512 and 720px (1024 and 1440px at 200% zoom) and phone landscape (740×360, 844×390).

Every public and admin page (home in card and list view, survey list and form, login, invite, dashboard, survey builder, responses, resource edit, admins) was loaded at each width in headless Chrome, checking three things: the page is never wider than the window, every button, link and form control is at least 44px tall, and the layout looks right in screenshots. The Read more drawer and the admin menu drawer were also opened at 300px and in landscape. Result: no horizontal page scroll at any width.

- **No horizontal scroll.** Wide tables scroll inside their own bordered container (`DataTable`), long text wraps (`break-words`, `min-w-0`), and the public header wraps its links onto a second row on very small phones.
- **Centred container.** Public and admin content sits in `mx-auto max-w-7xl` (80rem), so on a 3000px screen it stays centred and readable.
- **Touch targets.** Buttons, inputs and selects in `src/components/ui` are 44px (`h-11`) at every width, since tablets and touch laptops are wide too. Switches, checkboxes and radios keep their look but get an invisible 44px hit area (`after:` inset). Text links that act as controls (table titles, back links, phone and website on cards) are `min-h-11`.
- **Mobile first, relative units, fluid spacing and type.** Styles start from the phone layout and add `sm:`/`md:`/`lg:` steps. Sizes are in rem through Tailwind. Page side padding is `clamp(1rem, 4vw, 2rem)`, and page titles scale smoothly with `clamp()`, so there are no sudden jumps between breakpoints.
- **Card grid:** 1 column on phones, 2 from 640px, 3 from 1024px, 4 from 1536px. The list view is one column at every width.
- **Portrait, landscape and 200% zoom:** drawers and dialogs scroll inside themselves when the screen is short, and zooming to 200% only makes the window narrower, which the widths above already cover.
- The admin sidebar becomes a menu drawer below 1024px, and the dashboard chart resizes to its container.

## Branches and CI/CD

Railway has one project with two environments, each with its own PostgreSQL, app service and variables: the development environment (named `production` in Railway, service `web`), deployed from branch `dev`, and `test` (service `web-app`), deployed from branch `test`.

- `ci.yml` runs on every pull request: commitlint on the commits, Prettier check, lint, type-check, tests, build.
- `pr-title.yml` checks every pull request title with commitlint too. Release pull requests from `dev` or `test` that still have GitHub's default title ("Dev", "Test") are renamed to `chore(release): merge dev into test` first; any other title must already follow the format.
- `deploy-dev.yml` / `deploy-test.yml` run on every push to `dev` / `test`:
  1. the whole of `ci.yml` first; if anything fails, nothing deploys;
  2. `prisma migrate deploy` against that environment's database;
  3. `railway link` + `railway up` to that Railway environment.
- Railway's own GitHub auto-deploy is off (the app service has no connected repo), so the checks can't be bypassed; only the pipeline deploys.
- Deploys use Railway **account tokens** (`RAILWAY_API_TOKEN`) because the free plan has no project tokens. An account token can reach the whole Railway account, so it lives only in GitHub Secrets and will be revoked after the assessment.

| GitHub (Settings → Secrets and variables → Actions) | Kind     | Value                                      |
| --------------------------------------------------- | -------- | ------------------------------------------ |
| `DEVELOPMENT_DATABASE_URL`                          | secret   | development Postgres `DATABASE_PUBLIC_URL` |
| `TEST_DATABASE_URL`                                 | secret   | test Postgres `DATABASE_PUBLIC_URL`        |
| `RAILWAY_DEVELOPMENT_TOKEN`                         | secret   | Railway account token                      |
| `RAILWAY_TEST_TOKEN`                                | secret   | Railway account token                      |
| `RAILWAY_PROJECT_ID`                                | variable | the Railway project id                     |

The Railway environment and app service names are set at the top of each deploy workflow (`RAILWAY_ENVIRONMENT`, `RAILWAY_SERVICE`, case-sensitive). Before deploying, the workflow looks up that exact service in that environment through Railway's API and deploys to it by id, failing with a clear message if either is missing. The database URLs are the public ones because GitHub Actions runs outside Railway's private network. The app itself uses the private `${{Postgres.DATABASE_URL}}` reference in its Railway variables.

## Structure

```
.github/workflows/
  ci.yml                       checks on every pull request: commitlint, Prettier, lint, type-check, tests, build
  pr-title.yml                 lints pull request titles; names release PRs (dev→test, test→main)
  deploy-dev.yml               push to dev: checks, migrate, deploy to the development environment
  deploy-test.yml              push to test: checks, migrate, deploy to the test environment
prisma/
  schema.prisma                data model: admins, invitations, notifications, surveys, versions, responses, resources, categories, analytics events, audit log
  migrations/                  SQL migrations applied by `prisma migrate deploy`
  seed/index.ts                seed entry: admins, categories, the Appendix A survey, sample responses and resources
  seed/data/                   seed data: admins.ts, survey.ts (Appendix A fields), resources.ts (fictional practices)
  rebuild-resources.ts         rebuilds every resource's card text from its stored answers
public/
  icons/                       PWA icons (192/512, any + maskable) and the logo SVG
  images/default-resource.svg  image shown when a resource has none
  sw.js                        service worker: static cache, offline page, never caches admin or API
src/
  proxy.ts                     redirects signed-out visitors away from /admin (real checks are in server code)
  app/                         Next.js App Router
    layout.tsx                 root layout: fonts, metadata, theme colour, service worker registration
    manifest.ts                web app manifest
    favicon.ico, icon.svg, apple-icon.png   site and home-screen icons
    forbidden.tsx              page for admins without permission
    offline/                   friendly offline page
    (public)/                  public site: header, footer, PostHog
      page.tsx                 home page: the resource directory
      survey/                  list of published surveys and the public form at /survey/[id]
    (auth)/                    sign-in page (/admin/login) and invitation page (/invite/[token])
    admin/(protected)/         admin portal, behind requireAdmin()
      layout.tsx               admin shell: sidebar, notification bell
      dashboard/               analytics: stat cards, category chart, filters
      survey/                  survey list, builder (/new, /[id]), responses list and detail
      resources/               resources list and edit page
      admins/                  admins list, invite form, edit page
      logs/                    audit log of admin actions
    api/
      auth/[...nextauth]/      Auth.js endpoints
      admin/me/                current admin (example protected API)
      public/resources/        public directory API: list and /[id] Read more data
      uploads/                 image upload (POST) and remove (DELETE /[key])
      files/[...path]/         serves images from the bucket
      events/                  stores "category used" events
  components/
    ui/                        shadcn/ui components (button, input, select, sheet, table, …)
    common/                    shared pieces: data table, filter bar, pagination, confirm dialog, page header, empty/loading/error states
    layout/                    admin shell and notification bell
    directory/                 home page: controls, results, resource card, Read more drawer
    survey-form/               dynamic form renderer, field inputs, image upload
    survey-builder/            survey editor, field editor, row actions, tabs
    responses/                 review panel and status badge
    resources/                 resource row actions
    admins/                    invite form, edit form, row actions
    auth/                      login and accept-invite forms
    dashboard/                 category chart and dashboard filters
    analytics/                 PostHog start-up on the public site
    pwa/                       service worker registration, install button, offline retry
  server/                      server-only code
    db/prisma-client.ts        the Prisma client
    auth/                      Auth.js config, login/logout actions, requireAdmin() session checks
    admins/                    admin and invitation actions, token helpers
    surveys/                   builder actions and public survey submission
    responses/                 approve and reject
    resources/                 edit, activate/inactivate, delete, cache invalidation
    directory/                 home page queries: filter, daily order, distance, Read more
    services/resource-display.ts  builds card text from answers through the card mapping
    notifications/             in-app notifications and admin emails
    email/                     Nodemailer transport, send functions, templates/
    storage/                   S3 bucket client, image save/read/delete, upload checks
    geocoding/geocode.ts       Nominatim address lookup
    analytics/                 category usage query and PostHog sessions query
    audit/log.ts               writes audit log rows
    security/rate-limit.ts     per-IP rate limiter
  validators/                  Zod schemas for every input, shared by client and server
  config/                      roles.ts (permissions), field-types.ts (field types, display roles), audit.ts (log labels)
  lib/                         small shared helpers: card mapping, survey snapshot, daily order and distance, analytics, cn()
  types/survey.ts              survey, field, answer and card mapping types
  generated/prisma/            Prisma client output (git-ignored)
tests/                         Vitest unit tests
docker-compose.yml             local PostgreSQL
prisma.config.ts               Prisma config: schema, migrations, seed command
next.config.ts                 Next.js config: cache components, sw.js headers, /admin redirect
eslint.config.mjs              lint rules, including kebab-case files and no `any`
commitlint.config.mjs          Conventional Commits rules
.env.example                   every environment variable, with placeholders
```

All file and folder names are kebab-case, except Next.js reserved files.

## What was left out and why

| Left out                                       | Why                                                                                                                                                                                     |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Drag-and-drop field ordering (bonus)           | Up and down buttons do the job and are keyboard and touch friendly; drag and drop would need an extra library for accessible behaviour.                                                 |
| Dockerfile for the app (bonus)                 | Railway builds the app directly; Docker is used only for local PostgreSQL (`docker-compose.yml`).                                                                                       |
| Cleanup of images uploaded but never submitted | Images upload before the form is sent, so abandoned forms leave files behind. A scheduled cleanup job is the fix if storage grows (`shortcut:` note in `src/app/api/uploads/route.ts`). |
| Shared rate limiter (Redis or Postgres)        | The limiter is in memory, which is correct for one instance per environment. It needs moving if the app scales out (`shortcut:` in `src/server/security/rate-limit.ts`).                |
| Time zones in dashboard filters                | Days run midnight to midnight UTC, the same as PostHog. Using the directory's time zone is a small change if admins need it (`shortcut:` in `src/validators/dashboard.ts`).             |
| Dashboard date range                           | Year, month and a single date cover the brief; a From/To range was removed to keep the filters simple.                                                                                  |
| Audit log retention and search                 | Rows are never pruned and the page filters by action and admin only; enough for this scale.                                                                                             |
| Real-time notifications                        | The bell refreshes on navigation instead of pushing live updates; websockets weren't worth it for an admin tool.                                                                        |
| List of pending invitations                    | Invitations are sent and accepted, but not listed or revoked in the UI; an unused link simply expires.                                                                                  |
| End-to-end tests                               | Unit tests cover the logic; the main flows were checked by hand and with scripted browser runs instead of a committed e2e suite.                                                        |
