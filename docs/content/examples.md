---
title: Examples
description: "Complete Megh sample apps in the repository: an admin dashboard with roles, an Inertia app with Angular, social sign-in, a blog on MeghORM, and a shop that runs as several processes."
---

# Examples

The Megh repository ships complete sample apps in
[`samples/`](https://github.com/meghjs/megh/tree/main/samples). Each one is
a normal Megh project, made with `megh new`, with its own `package.json`,
README and tests. Read them to see how the parts fit together in a real app,
or copy one as the start of yours.

## Which one to read

| You want to see | Sample |
|---|---|
| Server-rendered pages, login, and roles and permissions | [admin-rbac](#admin-rbac) |
| A single-page app with Inertia and Angular | [angular-crm](#angular-crm) |
| Sign in with GitHub, Google or Microsoft | [social-signin](#social-signin) |
| MeghORM from migrations to queries | [orm-blog-api](#orm-blog-api) |
| Events, queues and workers across several processes | [distributed-shop](#distributed-shop) |
| A live dashboard of metrics, traces and logs | [megh monit](#watching-an-app-with-megh-monit) |

For a plain REST API with controllers, DTO validation and OpenAPI, start from
`npx @meghjs/cli new my-api`: that scaffold is the API starter. For other
frontends, see the [starter kits](/advanced/starter-kits/).

## admin-rbac

<Badge type="tip" text="Megh Template" /> <Badge type="tip" text="Sessions" /> <Badge type="tip" text="Roles & permissions" /> <Badge type="tip" text="MeghORM · SQLite" />

<div class="shots">

![admin-rbac: the dashboard, with user stats, sign-ups and roles](/examples/admin-rbac-dashboard-dark.webp)
![admin-rbac: the dashboard, with user stats, sign-ups and roles](/examples/admin-rbac-dashboard-light.webp)
![admin-rbac: the Roles page, with system roles and permission counts](/examples/admin-rbac-roles-dark.webp)
![admin-rbac: the Roles page, with system roles and permission counts](/examples/admin-rbac-roles-light.webp)

</div>

A server-rendered admin panel: sign up, log in, a dashboard, and screens to
manage users, roles and permissions. Pages are [Megh Template](/advanced/views)
views in the Megh UI kit, dark and light, with no frontend build step.

- **Permissions, not role names.** Routes ask for a permission with
  `@Authorized({ permissions: ['users.create'] })` or
  `gate.authorize('users.view')`, and views hide what the user can't use with
  `@can('users.create') … @endcan`.
- **Admins manage access in the UI.** They create roles, add permissions and
  tick which role gets which. Permissions the code checks are marked
  **System** and can't be deleted, and the Administrator role always has
  everything, so nobody locks the admins out.
- **Forms** with validation errors, old input and method override (`PUT`,
  `DELETE` from HTML forms).
- **[MeghORM](/advanced/orm)** on SQLite: users with their roles and
  permissions loaded in one query, a seeder with demo accounts, and e2e tests
  on an in-memory database.

```sh
cd samples/admin-rbac
npm install
cp .env.example .env   # then set SESSION_SECRET
npm run db:migrate && npm run db:seed
npm run start:dev      # http://localhost:4000
```

Sign in as `admin@example.com`, `editor@example.com` or `user@example.com`,
all with the password `password`, to see what each role can do.

[Browse admin-rbac on GitHub →](https://github.com/meghjs/megh/tree/main/samples/admin-rbac)

## angular-crm

<Badge type="tip" text="Inertia.js" /> <Badge type="tip" text="Angular 22" /> <Badge type="tip" text="Vite" /> <Badge type="tip" text="Auth" />

<div class="shots">

![angular-crm: the dashboard, showing what the admin role can do](/examples/angular-crm-dashboard-dark.webp)
![angular-crm: the dashboard, showing what the admin role can do](/examples/angular-crm-dashboard-light.webp)
![angular-crm: the contacts list with search and actions](/examples/angular-crm-contacts-dark.webp)
![angular-crm: the contacts list with search and actions](/examples/angular-crm-contacts-light.webp)

</div>

A starter app on Megh, [Inertia](/advanced/inertia) and Angular: user
accounts, roles and permissions, around a small contacts list. Angular 22 is
zoneless, with standalone components and signals, compiled by the Analog Vite
plugin. Inertia has no official Angular adapter, so the sample includes one,
built on `@inertiajs/core` the way the official Vue, React and Svelte adapters
are.

- **Accounts:** log in, sign up, log out, and forgot and reset password. Five
  failed logins lock an email and IP pair out for a minute.
- **Settings:** profile, password, theme, and deleting the account.
- **Roles and permissions:** what a role can do is one edit in
  `src/auth/permissions.ts`. The sidebar and buttons hide what the user can't
  use, and the server checks every request anyway.
- **Inertia features:** shared props, flash messages, partial reloads, asset
  versioning, and a 403 or 404 that renders an `Error` page instead of the
  Inertia client's modal.

```sh
cd samples/angular-crm
npm install
npm run start:dev      # http://localhost:4000, Vite dev server on :5183
```

Users and contacts are kept in memory, so they reset on restart. The sample's
README lists what works and the known issues.

[Browse angular-crm on GitHub →](https://github.com/meghjs/megh/tree/main/samples/angular-crm)

## social-signin

<Badge type="tip" text="@meghjs/oauth" /> <Badge type="tip" text="Sessions" /> <Badge type="tip" text="Megh Template" />

<div class="shots">

![social-signin: sign in with GitHub, Google or Microsoft](/examples/social-signin-login-dark.webp)
![social-signin: sign in with GitHub, Google or Microsoft](/examples/social-signin-login-light.webp)
![social-signin: signed in, with buttons to link more accounts](/examples/social-signin-home-dark.webp)
![social-signin: signed in, with buttons to link more accounts](/examples/social-signin-home-light.webp)

</div>

Sign in with GitHub in a server-rendered app, with
[`@meghjs/oauth`](/advanced/oauth). Google and Microsoft buttons appear
when their client IDs are set. There's no password and no database, so the
sample is about the sign-in itself.

- **The whole flow:** `/auth/:provider` sends the browser to the provider, and
  the callback reads the profile, finds or creates the user and signs them in.
- **Session safety:** `session.regenerate()` gives a new session ID on sign-in,
  and `session.intended()` returns the user to the page they wanted.
- **Account linking** by verified email only, and a route to link another
  provider while signed in.
- **Errors:** a cancelled, expired or replayed sign-in ends on `/login` with
  the reason as a flash message.
- **End-to-end tests against a fake GitHub,** including login CSRF and an
  unverified email.

```sh
cd samples/social-signin
npm install
cp .env.example .env   # SESSION_SECRET, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET
npm run start:dev      # http://localhost:4000
```

Register a GitHub OAuth app first, with the callback URL
`http://localhost:4000/auth/github/callback`. The README walks through it.
For the same sign-in on a database, `npx megh sc:auth --social github`
[generates it](/cli/scaffold/auth).

[Browse social-signin on GitHub →](https://github.com/meghjs/megh/tree/main/samples/social-signin)

## orm-blog-api

<Badge type="tip" text="MeghORM" /> <Badge type="tip" text="Migrations" /> <Badge type="tip" text="SQLite" /> <Badge type="tip" text="OpenAPI" />

<div class="shots">

![orm-blog-api: the generated OpenAPI docs at /docs](/examples/orm-blog-api-docs-dark.webp)
![orm-blog-api: the generated OpenAPI docs at /docs](/examples/orm-blog-api-docs-light.webp)

</div>

A blog API with users, posts, comments and tags, on
[MeghORM](/advanced/orm) and SQLite. It follows the whole ORM workflow:
write migrations, generate models from them with `megh make:model`, add
relations, and query.

| Feature | Where to look |
|---|---|
| `hasMany`, `belongsTo`, `belongsToMany` with pivot columns | `src/models/*.model.ts` |
| Reusable scopes (`published`, `tagged`) | `src/models/post.model.ts` |
| Nested eager loading (`comments.author`) | `PostService.find` |
| `whereHas`, `whereDoesntHave`, `withCount` | `UserService`, `PostService`, `StatsService` |
| `paginate()` and `cursorPaginate()` | `PostService.list`, `PostService.feed` |
| Transactions, `related().create()` and `sync()` | `PostService.create`, `syncTags` |
| Soft deletes, trash and restore | `PostService.remove`, `trash`, `restore` |
| `sum`, `avg`, `max`, `count` | `StatsService` |
| Seeding | `src/database/seed.ts` |

```sh
cd samples/orm-blog-api
npm install
cp .env.example .env
npm run db:migrate && npm run db:seed
npm run start:dev      # API docs at http://localhost:4000/docs
```

[Browse orm-blog-api on GitHub →](https://github.com/meghjs/megh/tree/main/samples/orm-blog-api)

## distributed-shop

<Badge type="tip" text="Distributed events" /> <Badge type="tip" text="Queues & workers" /> <Badge type="tip" text="Redis · Postgres" /> <Badge type="tip" text="Docker Compose" />

<div class="shots">

![distributed-shop: the dashboard served by web-b, with orders, stock and its cached catalog](/examples/distributed-shop-dashboard-dark.webp)
![distributed-shop: the dashboard served by web-b, with orders, stock and its cached catalog](/examples/distributed-shop-dashboard-light.webp)

</div>

A small shop that runs as two web replicas and a worker, to show how Megh
spreads work between processes. Place an order on the dashboard and follow it:

1. The replica that took the order dispatches `OrderPlacedEvent`, a
   [`@DistributedEvent`](/advanced/events).
2. A listener reserves the stock **on one replica**: the replicas share its
   group.
3. A `broadcast: true` listener clears the catalog cache **on every replica**.
4. A [queue](/advanced/queue) job confirms the order **in the worker
   process**, started with `megh worker:run`.

An `@Interval` [task](/advanced/scheduler) runs once per tick across the
replicas, and every handler writes to an activity table, so the dashboard
shows what ran on which process.

```sh
# once, at the repo root
npm install && npm run build

cd samples/distributed-shop
docker compose up --build   # web-a on :4001, web-b on :4002
```

[Browse distributed-shop on GitHub →](https://github.com/meghjs/megh/tree/main/samples/distributed-shop)

## Watching an app with megh monit

<Badge type="tip" text="megh monit" /> <Badge type="tip" text="Traces" /> <Badge type="tip" text="Live logs" />

<div class="shots">

![megh monit: the Overview tab, with requests per second, latency and the last five minutes](/examples/monit-overview-dark.webp)
![megh monit: the Overview tab, with requests per second, latency and the last five minutes](/examples/monit-overview-light.webp)
![megh monit: a placed order's trace, with each lifecycle step and its SQL queries](/examples/monit-trace-dark.webp)
![megh monit: a placed order's trace, with each lifecycle step and its SQL queries](/examples/monit-trace-light.webp)
![megh monit: the Logs tab, one line per request, each linking to its trace](/examples/monit-logs-dark.webp)
![megh monit: the Logs tab, one line per request, each linking to its trace](/examples/monit-logs-light.webp)

</div>

[`megh monit`](/advanced/monitoring) opens a live dashboard for a running
app. The screenshots watch web-a in [distributed-shop](#distributed-shop), which turns
it on with `app.useMonitor()`:

- **Overview:** requests per second, p95 latency, the 5xx rate, heap, CPU and
  event loop lag, with charts of the last five minutes.
- **Traces:** every recent request as a waterfall. A placed order shows its
  lifecycle steps (hooks, body parsing, validation, the handler, sending) and
  the `SELECT` and `INSERT` the ORM ran, each with its time.
- **Logs:** every line the app writes, streamed live, each linking to its
  request's trace.

With the distributed-shop stack running:

```sh
npx megh monit --url http://localhost:4001 --token distributed-shop-demo --open
```

The token is the demo one from the sample's `docker-compose.yml`. For your own
app, `app.useMonitor()` and `npx megh monit --open` are enough while you
develop; see [Monitoring](/advanced/monitoring) for watching a remote app.

## Running a sample

Clone the repository and build the packages once, at the repository root:

```sh
git clone https://github.com/meghjs/megh.git
cd megh
npm install && npm run build
```

The samples depend on the repository's `@meghjs/*` packages through `file:`
links, so they always run against the current source. Then `cd` into a
sample and follow the steps above. Tests run with `npm test` (`npm run test:e2e`
in angular-crm, after `npm run build:frontend`).

To use a sample outside the repository, copy its folder and, in its
`package.json`, replace each `file:` version of an `@meghjs/*` package with a
published version.
