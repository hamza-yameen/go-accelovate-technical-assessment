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

**Card mapping.** `Survey.cardMapping` names the fields behind each part of a card. `buildResourceFields` (`src/server/services/resource-display.ts`) resolves it into `Resource.displayData`, `name` and `searchText` on approval and on edit. Every other answer appears only in "Read more".

| Card part   | Fields                                                         |
| ----------- | -------------------------------------------------------------- |
| Title       | `practiceName` (falls back to `providerName`)                  |
| Subtitle    | `providerName`                                                 |
| Badges      | `category`                                                     |
| Description | `specialty` + `additionalInfo`                                 |
| Address     | `streetAddress`, `city`, `state`, `zipCode`                    |
| Phone       | `phone`                                                        |
| Website     | `website`                                                      |
| Hours       | `hoursStartDay`–`hoursEndDay`, `hoursStartTime`–`hoursEndTime` |
| Age range   | `ageRange`                                                     |
| Wait        | `averageWait`                                                  |
| Image       | `image` (default image when empty)                             |

**Seed.** `npm run db:setup` runs on an empty database. It creates the admin from `SEED_ADMIN_*` (Argon2id hash), the 5 categories, the Appendix A survey (published as version 1, with 7 section headings and 28 answer fields; item 28's terms text lives in `Survey.termsText`), 12 approved sample resources with coordinates filled in, and 2 pending responses to try the approval flow. All data is fictional. Every write is an upsert that never overwrites, so re-seeding is safe and keeps admin edits.

**Field types.** The `FieldType` enum matches brief 4.6. `SECTION_HEADING` fields group the form and the "Read more" view into the Appendix A sections. `TERMS` shows `Survey.termsText` and stores the required "I agree" checkbox.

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
src/
  proxy.ts                fast redirect for /admin (real auth checks live in server code)
  app/                    (public)/, (auth)/, admin/(protected)/, api/, offline/
  components/             ui/ (shadcn), common/ (data table, pagination, confirm dialog, empty/loading/error states), layout/ (admin shell, notification bell), auth/, directory/, survey-form/, survey-builder/, charts/
  server/                 db/, auth/, services/, repositories/, email/, storage/, geocoding/, security/, analytics/
  validators/             Zod schemas shared by client and server
  config/                 roles.ts: permissions per role
  hooks/ lib/ types/
  generated/prisma/       Prisma client output (git-ignored)
tests/
```

All file and folder names are kebab-case, except Next.js reserved files.
