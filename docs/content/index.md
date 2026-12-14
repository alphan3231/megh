---
layout: home

hero:
  name: MEGH
  text: TypeScript-first full-stack web framework built on Fastify
  tagline: Decorator-based routing, dependency injection, validation, an ORM, social sign-in and OpenAPI docs on the server; server-rendered views or Vue, React and Svelte pages with Inertia in the browser. With minimal boilerplate.
  image:
    src: /megh-logo.svg
    alt: Megh
  actions:
    - theme: brand
      text: Get Started
      link: /getting-started/introduction
    - theme: alt
      text: Quick Start
      link: /getting-started/usage
    - theme: alt
      text: GitHub
      link: https://github.com/meghjs/megh

features:
  - title: Routing, DI & validation
    details: Controllers, inline routes and modular features with built-in DI. Validate input with compiled DTO decorators or any Standard Schema library (Zod, Valibot, ArkType).
    link: /core-concept/controller
    linkText: Explore the basics
  - title: Full-stack with Views & Inertia
    details: Render Megh Template server views or ship Vue, React and Svelte single-page apps with Inertia.js and Vite hot module replacement.
    link: /advanced/inertia
    linkText: Build full-stack
  - title: MeghORM & database tooling
    details: Type-safe decorator models, relations and a query builder for PostgreSQL, MySQL, SQLite and SQL Server, plus migrations, seeders and factories.
    link: /advanced/orm
    linkText: Explore MeghORM
  - title: Queues, messaging & realtime
    details: Background queues, dedicated workers, distributed events and a transactional outbox over Redis, RabbitMQ or Kafka, alongside cron scheduling, mail, notifications and Socket.IO.
    link: /advanced/messaging
    linkText: Background work
  - title: Secure & observable
    details: Deny-by-default authorization, sessions, social sign-in with Google, GitHub, Apple or any OpenID Connect provider, password hashing, OpenTelemetry tracing and live request waterfalls in megh monit.
    link: /core-concept/authentication
    linkText: Security & operations
  - title: Built for AI & coding agents
    details: Expose routes as guarded LLM tools with @Tool, run durable @Agent loops on queues, and connect Claude Code, Cursor or VS Code via the Megh MCP server.
    link: /ai/mcp
    linkText: Explore AI & MCP
---

## Create an app in seconds

Megh needs **Node.js 22 or newer**. Scaffold an API, an Inertia SPA or a server-rendered app:

::: code-group
```sh [REST API]
npx @meghjs/cli new myapi
cd myapi
npm run start:dev
```

```sh [Inertia SPA]
npx @meghjs/cli new myapp --inertia        # Vue (default)
# npx @meghjs/cli new myapp --inertia react  (or svelte)
cd myapp
npm run start:dev
```

```sh [Server-rendered Views]
npx @meghjs/cli new myapp --mvc
cd myapp
npm run start:dev
```
:::

## The Megh ecosystem

One framework at the centre, plugins you install when you need them, and
tooling for you and your coding agent. Every package shares one version and
one DI container.

<MeghEcosystem />

## See it in code

::: code-group
```ts [app.ts]
import { Megh } from '@meghjs/core';
import { UserController } from './controllers/user.controller';

const app = Megh.createApplication();

app.useMeghORM();
app.useOpenApi({ info: { title: 'My API', version: '1.0.0' }, provider: 'scalar' });
app.useMonitor();
app.useControllers([UserController]);

app.run(); // PORT from env, or :4000
```

```ts [API & Validation]
import { Controller, Get, Post, Patch, Param, Body, IsEmail, IsString } from '@meghjs/core';
import { z } from 'zod';
import { UserService } from '../services/user.service';

class CreateUserDto {
  @IsString() name!: string;
  @IsEmail() email!: string;
}

const RenameUser = z.object({ name: z.string().min(2) });

@Controller('/users')
export class UserController {
  constructor(private readonly users: UserService) {}

  @Get('/:id')
  find(@Param('id') id: number) {
    return this.users.find(id);
  }

  @Post('/')
  create(@Body() dto: CreateUserDto) {
    return this.users.create(dto); // compiled DTO validation + whitelisting
  }

  @Patch('/:id/name')
  rename(@Param('id') id: number, @Body(RenameUser) body: z.infer<typeof RenameUser>) {
    return this.users.rename(id, body.name); // Standard Schema (Zod, Valibot, ArkType)
  }
}
```

```ts [MeghORM]
import { Model, Table, PrimaryKey, AutoIncrement, Column, CreatedAt, HasMany } from '@meghjs/orm';
import { Post } from './post.model';

@Table('users')
export class User extends Model {
  @PrimaryKey() @AutoIncrement() id?: number;
  @Column({ unique: true }) email!: string;
  @Column() name!: string;
  @CreatedAt() createdAt?: Date;
  @HasMany(() => Post) posts?: Post[];
}

// Column names, value types and loaded relations are checked by TypeScript:
const users = await User.where('email', 'like', '%@acme.io')
  .with('posts')
  .orderBy('name')
  .get();
```

```ts [Inertia & Views]
import { Controller, Get, Param, Results } from '@meghjs/core';
import { UserService } from '../services/user.service';

@Controller('/users')
export class UsersPageController {
  constructor(private readonly users: UserService) {}

  // Vue, React or Svelte SPA page via Inertia.js
  @Get('/:id')
  show(@Param('id') id: number) {
    return Results.Inertia('Users/Show', {
      user: () => this.users.find(id),
    });
  }

  // Server-rendered Megh Template view (views/users/profile.megh.html)
  @Get('/:id/profile')
  profile(@Param('id') id: number) {
    return Results.View('users.profile', { user: this.users.find(id) });
  }
}
```

```ts [Social Sign-in]
import { Controller, Get, MeghSession, Param, Results, Session } from '@meghjs/core';
import { OAuthManager, github, google } from '@meghjs/oauth';
import { UsersService } from '../services/users.service';

// app.ts
app.useSession({ loginPath: '/login' });
app.useOAuth({ providers: { github: github(), google: google() } });

@Controller('/auth')
export class AuthController {
  constructor(
    private readonly oauth: OAuthManager,
    private readonly users: UsersService,
  ) {}

  // <a href="/auth/github">Continue with GitHub</a>
  @Get('/:provider')
  signIn(@Param('provider') provider: string) {
    return this.oauth.redirect(provider);
  }

  @Get('/:provider/callback')
  async callback(@Param('provider') provider: string, @Session() session: MeghSession) {
    const { profile } = await this.oauth.callback(provider); // same shape for every provider
    const user = await this.users.findOrCreate(profile);
    session.regenerate().set('userId', user.id);
    return Results.Redirect('/');
  }
}
```

```ts [Queues & Events]
import {
  Queue, MeghQueue, JobHandler, Job, DistributedEvent, MeghEvent, Mailer,
} from '@meghjs/core';
import { WelcomeMail } from '../mail/welcome.mail';

@DistributedEvent('order.placed')
export class OrderPlaced extends MeghEvent<{ orderId: number; total: number }> {}

@Queue({ name: 'email' }) // memory in dev, Redis or RabbitMQ in production
export class EmailQueue extends MeghQueue<{ email: string }> {
  constructor(private readonly mailer: Mailer) {
    super();
  }

  @JobHandler('welcome')
  async sendWelcome(job: Job<{ email: string }>) {
    // Runs in-process or in its own process via `npx megh worker:run`
    await this.mailer.to(job.data.email).send(new WelcomeMail());
  }
}
```

```ts [AI Tools & Agents]
import { Controller, Authorized, Get, Param } from '@meghjs/core';
import { Tool, Agent, MeghAgent } from '@meghjs/ai';
import { OrderService } from '../services/order.service';

@Controller('/orders')
export class OrderController {
  constructor(private readonly orders: OrderService) {}

  @Get('/:id')
  @Authorized()
  @Tool({ description: 'Look up an order by ID.', tags: ['orders'] })
  find(@Param('id') id: string) {
    return this.orders.find(id); // runs through auth, validation and rate limits
  }
}

@Agent({
  model: { provider: 'anthropic', id: 'claude-sonnet-5-5' },
  system: 'Triage support tickets and look up the order before answering.',
  tools: { tags: ['orders'] },
  limits: { steps: 20, tokens: 200_000, duration: '15m' },
})
export class SupportTriageAgent extends MeghAgent<{ ticketId: string }> {}
```
:::

Want to see a whole app? The [examples](/examples) cover an admin dashboard, an Inertia app with Angular, social sign-in, a blog on MeghORM and a multi-process shop.

Growing beyond a handful of controllers? Group routes, middleware, tasks and health checks into [Features](/core-concept/features) with `Megh.createFeature()`, or scaffold complete domains and auth with the [CLI](/cli/scaffold/).

## Packages

Install only what your app uses. The ORM and social sign-in are their own packages, and integrations such as OpenAPI, CORS, uploads, Socket.IO, database drivers and the Redis, RabbitMQ and Kafka clients are optional installs.

| Package | Purpose | Docs |
| --- | --- | --- |
| `@meghjs/core` | The framework: routing, DI, validation, auth, views, Inertia, queues, messaging, mail and monitoring | [Introduction](/getting-started/introduction) |
| `@meghjs/orm` | MeghORM on [Kysely](https://kysely.dev): models, relations, migrations, seeders and factories | [MeghORM](/advanced/orm) |
| `@meghjs/oauth` | Social sign-in with OAuth 2.0 and OpenID Connect providers, for server-rendered, single-page and mobile apps | [Social Sign-in](/advanced/oauth) |
| `@meghjs/cli` | Project creation, dev server, dedicated workers, migrations, generators and scaffolding | [CLI](/cli/basic) |
| `@meghjs/ai` | Expose routes as guarded LLM `@Tool`s and run durable `@Agent` loops on queues | [LLM Tools](/ai/tools) · [Agents](/ai/agents) |
| `@meghjs/mcp` | MCP server for Claude Code, Cursor and VS Code with live docs and project tools | [MCP Server](/ai/mcp) |
| `@meghjs/data` | Optional TypeORM and Knex database integrations | [TypeORM & Knex](/advanced/database) |

Upgrading from 0.9? Read [Upgrading to 0.10](/getting-started/upgrading-0.10). Coming from Avleon? See [Moving from Avleon](/getting-started/upgrading-megh).
