# Megh samples

Small, complete apps built with Megh. Each one is a normal Megh project,
scaffolded with `megh new`, with its own `package.json`, tests and README.

| Sample | Shows |
|---|---|
| [`admin-rbac`](./admin-rbac) | Server-rendered views in the Megh UI kit, sessions, sign-up and login, roles and permissions with `@Authorized` and gates, managing users, roles and permissions, forms with validation errors and method override. Megh ORM on SQLite. |
| [`angular-crm`](./angular-crm) | An Inertia.js single-page app with Angular 22 pages in the Megh UI kit, compiled by the Analog Vite plugin: sign-in with roles and permissions, contacts, settings, shared props, flash messages, partial reloads and asset versioning. Its README lists what works and the known issues. |
| [`social-signin`](./social-signin) | Sign in with GitHub, Google or Microsoft in a server-rendered app: `@meghjs/oauth`, sessions (`regenerate()` on sign-in, `intended()` to return to the page wanted, flash messages for a cancelled sign-in), linking accounts by verified email, views in the Megh UI kit. End-to-end tests against a fake GitHub. No database. |
| [`orm-blog-api`](./orm-blog-api) | The Megh ORM on SQLite: migrations, models generated from them with `megh make:model`, relations, eager loading, `whereHas`, `withCount`, scopes, offset and cursor pagination, aggregates, soft deletes, transactions, seeding. |
| [`distributed-shop`](./distributed-shop) | An app that runs as several processes, in Docker Compose with Redis and Postgres: distributed events, a listener shared by the replicas and a `broadcast` one that runs on each, queues and a worker process (`megh worker:run`), an `@Interval` that runs once across replicas. Megh views in the Megh UI kit show what ran where. |

For a plain API with controllers, DTO validation and OpenAPI, start from
`npx @meghjs/cli new my-api`: that scaffold is the API starter.

## Running a sample

```bash
cd samples/orm-blog-api
npm install
npm run db:migrate     # creates database.sqlite
npm run start:dev      # http://localhost:4000
npm test && npm run test:e2e
```

Build the packages once first (`npm install && npm run build` in the repo
root): the samples depend on this repo's `@meghjs/*` packages
(`core`, `cli`, and `orm` or `oauth` where used) through `file:` links, so they always run against the current source.

## Using a sample outside this repo

Copy the folder, then in its `package.json` replace every `file:` version of
a `@meghjs/*` package with a published version (e.g. `^0.10.0`).
In `orm-blog-api`, also drop the `baseUrl` / `paths` entries from
`tsconfig.json`; they only work around the linked package.
