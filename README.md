# Resource Directory

Next.js 16 · Prisma 7 · PostgreSQL · Railway

## Local setup

```bash
nvm use                 # Node 22 (see .nvmrc)
cp .env.example .env    # then fill in real values
npm install             # also runs `prisma generate`
npm run db:up           # local Postgres via Docker
npm run db:setup        # apply migrations + seed: empty DB to working demo (safe to re-run)
npm run dev
```

## Scripts

| Script                                 | What it does                                 |
| -------------------------------------- | -------------------------------------------- |
| `dev` / `build` / `start`              | Next.js                                      |
| `lint` / `typecheck` / `test`          | ESLint, `tsc` (after `next typegen`), Vitest |
| `db:up`                                | Start Postgres from `docker-compose.yml`     |
| `db:migrate` / `db:deploy` / `db:seed` | Prisma migrate dev / migrate deploy / seed   |
| `db:setup`                             | Migrate deploy, then seed (one-command demo) |
| `db:reset`                             | Drop, re-apply all migrations, then seed     |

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

| Library                             | Why                                                                                                                                                                                                                                                      |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tailwind CSS + shadcn/ui            | The whole UI kit. shadcn copies components into `src/components/ui`, so we own the code and add no runtime UI framework.                                                                                                                                 |
| Recharts (later)                    | Dashboard charts only; added when the first chart is built. No other UI libraries.                                                                                                                                                                       |
| Zod                                 | One schema validates untrusted input (forms, API bodies, query params, env) at runtime **and** gives the TypeScript type via `z.infer`, so client and server share one source of truth in `src/validators/`. TypeScript alone checks nothing at runtime. |
| Prisma                              | Typed DB access and migrations.                                                                                                                                                                                                                          |
| Vitest                              | Test runner: fast, native ESM + TypeScript, Jest-compatible API, no Babel setup.                                                                                                                                                                         |
| `@node-rs/argon2`                   | Admin password hashing. Argon2id is the OWASP-recommended algorithm; this package ships prebuilt binaries, so no `node-gyp` build on CI or Railway.                                                                                                      |
| Auth.js (NextAuth v5)               | Admin sign-in with email and password (Credentials provider, JWT session cookie). Pinned to `5.0.0-beta.32`, the release that supports Next 16.                                                                                                          |
| Prettier, ESLint, commitlint, husky | Formatting, code rules, commit message rules, local Git hook.                                                                                                                                                                                            |

## Data model decisions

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
| Age range                 | `ageRange`                                                     |                                              |
| Average wait              | `averageWait`                                                  |                                              |
| Image                     | `image`                                                        | Image fields only; default image when empty  |

Every other role holds one field. Section headings and the terms field can't have a role. The server rejects a draft that breaks these rules.

**Seed.** `npm run db:setup` runs on an empty database. It creates the admin from `SEED_ADMIN_*` (Argon2id hash), the 5 categories, the Appendix A survey (published as version 1, with 7 section headings and 28 answer fields; item 28's terms text lives in `Survey.termsText`), 12 approved sample resources with coordinates filled in, and 2 pending responses to try the approval flow. All data is fictional. Every write is an upsert that never overwrites, so re-seeding is safe and keeps admin edits.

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

**Image storage.** Images are saved in `uploads/` at the project root (git-ignored) under a random name, `<uuid>.png|jpg|webp`. The server checks the size (2 MB) and the real type from the file's first bytes, not the name or the browser's content type. `SurveyResponse.imagePath` holds the name, and `GET /api/files/<name>` serves it (only names in that exact format, so no path tricks). No upload means `imagePath` stays empty and the card uses the default image. Server actions accept bodies up to 3 MB (`next.config.ts`), so a 2 MB image plus form overhead fits and anything much larger is refused before it is read. On Railway, mount a volume at `/app/uploads`, or uploads are lost on every deploy.

**Reviewing responses.** `/admin/survey/responses` lists responses with server-side pagination (10 per page), a status filter and a search over the text of every answer (raw SQL `answers::text ILIKE`, with `%` and `_` escaped). The detail page renders a response from the `SurveyVersion` it was submitted against, grouped by its section headings, so later survey edits never change how an old response reads. Approve and Reject take an optional note and record the reviewer and time. Only `PENDING` responses can be reviewed; a rejected response can't be approved later.

**Approving** (`src/server/responses/actions.ts`):

1. Build the card text (`buildResourceFields`) from the response's version and the survey's card mapping.
2. Geocode the address. This runs before the transaction, so a slow network call never holds database locks.
3. In one transaction: switch the response from `PENDING` to `APPROVED` (an `updateMany` that only matches a pending response), then create the `Resource` with its display data, search text, coordinates, the link to its source response and its categories (`connectOrCreate` by name, so a new category option in the survey just works).

Double approval is blocked twice over: only one request can flip a response out of `PENDING` (the other sees zero rows updated and gets "already reviewed"), and `Resource.sourceResponseId` is unique.

**Geocoding.** Addresses become coordinates at approval time with OpenStreetMap Nominatim (`src/server/geocoding/geocode.ts`, free, no key; set `GEOCODER_USER_AGENT` to a real contact, because Nominatim answers 403 to placeholders). One request per approval fits Nominatim's 1 request/second policy. **If geocoding fails** (address not found, service down, or slower than 5 seconds), the response is still approved and the resource is stored with no coordinates. It is marked "No distance" in the admin, still appears on the home page and in search and category filters, but is left out of distance sorting and shows no distance. Failures are logged with their HTTP status.

**Distance (Haversine).** Distance between the visitor (`lat1, lon1`) and a resource (`lat2, lon2`) is the great-circle distance on a sphere with the Earth's mean radius R = 3,958.8 miles:

```
a = sin²((lat2 − lat1) / 2) + cos(lat1) · cos(lat2) · sin²((lon2 − lon1) / 2)
d = 2 · R · asin(√a)
```

with angles in radians. It is accurate to about 0.5% (the Earth is not a perfect sphere), which is plenty for "nearest clinic". It runs in SQL on the server, so sorting and paging by distance happen in the database, and resources without coordinates are skipped.

**Invitations.** An invitation carries the `role` the invitee gets on joining. Deleting the inviting admin keeps the invitation and clears `invitedById`.

## Authentication and access control

Admins sign in at `/admin/login` with email and password. Passwords are hashed with Argon2id. Sign-in is refused for any admin whose status is not `ACTIVE`, and the error message does not say whether the email exists. Unknown emails are checked against a dummy hash, so response time doesn't reveal it either.

**Three layers protect `/admin` and `/api/admin`:**

1. `src/proxy.ts` redirects to the login page (or answers 401 for `/api/admin/*`) when no session cookie is present. It only checks that the cookie exists, so it never grants access by itself.
2. The admin layout (`src/app/admin/(protected)/layout.tsx`) re-checks the session on the server before rendering the shell.
3. Every admin page, API route and server action calls `requireAdmin(permission)` or `withAdminApi(permission, handler)` from `src/server/auth/session.ts`. This is the check that matters. It loads the admin from the database on every request, so a disabled or deleted admin loses access immediately, even with a valid cookie.

**Roles and permissions.** `src/config/roles.ts` maps each permission to the roles that hold it. Code checks permissions, never role names. `SUPER_ADMIN` has every permission; `ADMIN` has every permission except `manageAdmins`. The sidebar hides links the admin can't use, and the page itself answers with the forbidden page (`forbidden()`, enabled by `experimental.authInterrupts`).

Verified against a production build: anonymous requests to every admin page redirect to login; `GET`/`POST /api/admin/me` return 401 both with no cookie and with a forged cookie that gets past the proxy; a disabled admin can't sign in, and an admin disabled mid-session gets 401 on the next request.

## Branches and CI/CD

- `ci.yml`: runs on every PR: commitlint, lint, type-check, tests, build.
- `deploy-dev.yml` / `deploy-test.yml`: on push to `dev` / `test`: run CI, `prisma migrate deploy`, then `railway up`.

GitHub secrets: `RAILWAY_DEV_TOKEN`, `RAILWAY_TEST_TOKEN` (Railway project tokens per environment), `DEV_DATABASE_URL`, `TEST_DATABASE_URL` (public Postgres URLs).
GitHub variable: `RAILWAY_SERVICE` (the app service name).

## Structure

```
.github/workflows/        ci.yml, deploy-dev.yml, deploy-test.yml
prisma/                   schema.prisma, migrations/, seed/ (index.ts + seeders, data/)
public/                   icons/, images/, sw.js
uploads/                  uploaded survey images (git-ignored)
src/
  proxy.ts                fast redirect for /admin (real auth checks live in server code)
  app/                    (public)/, (auth)/, admin/(protected)/, api/, offline/
  components/             ui/ (shadcn), common/ (data table, pagination, confirm dialog, empty/loading/error states), layout/ (admin shell, notification bell), auth/, directory/, survey-form/, survey-builder/, charts/
  server/                 db/, auth/, surveys/ (builder and submit actions), storage/ (image uploads), security/ (rate limit), services/, repositories/, email/, geocoding/, analytics/
  validators/             Zod schemas shared by client and server
  config/                 roles.ts: permissions per role; field-types.ts: field types and display roles
  hooks/ lib/ types/
  generated/prisma/       Prisma client output (git-ignored)
tests/
```

All file and folder names are kebab-case, except Next.js reserved files.
