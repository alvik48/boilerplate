---
id: repository-backend
title: 'Backend Development'
description: 'Backend Development for contributors working in this monorepo.'
type: guide
audience: [developer, agent]
---

# Backend Development

Backend apps are NestJS services under `apps/backend.<name>`.

## Starting Point

Create new services by copying `templates/apps.backend`. See
[templates.md](templates.md).

The template includes:

- NestJS 11.
- `ConfigModule.forRoot({ isGlobal: true })`.
- Health controller at `/health`.
- `API_PORT` and `API_HOST` support in `src/main.ts`.
- Jest test script.
- ESLint and Prettier scripts.

## Architecture Rules

- Organize by feature module, not by technical layer folders.
- Prefer constructor injection.
- Avoid circular module dependencies.
- Keep provider exports explicit.
- Use events or queues for decoupled side effects when synchronous coupling would
  make services brittle.
- Add health checks for services that own external connections or background
  workers.

See [code-design.md](code-design.md) for decomposition, over-engineering, and
performance rules that apply to every change.

## Layer Responsibilities

| Participant                                                 | Owns                                                                                   | Must not                                                                                                |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Controller `*.controller.ts`                                | Route, status codes, request/response DTOs, auth decorators, one call into the feature | Business branching, more than one collaborator call, Prisma/HTTP client access, building domain objects |
| DTO + pipes                                                 | Shape and format of external input                                                     | Business invariants                                                                                     |
| Use-case service `<feature>.service.ts`                     | Step order, transaction boundary, cross-collaborator sequencing, mapping domain errors | SQL/query construction, HTTP framework details beyond thrown exceptions                                 |
| Domain `<feature>/domain/*`                                 | Business invariants, calculations, state transitions — plain functions and classes     | Importing `@nestjs/*`, Prisma, or HTTP clients                                                          |
| Data access `<feature>/data/*` or a `packages/db-*` package | Query construction, row → domain mapping                                               | Business decisions                                                                                      |

**This table describes responsibilities, not a mandatory folder set.** A layer
appears when its responsibility appears. A feature with no business invariants
has no `domain/`. A feature that reads nothing has no `data/`. Creating empty
layers to match the table is exactly the speculative structure
[code-design.md](code-design.md#anti-over-engineering) rules out.

Concretely: a health endpoint returning a constant needs no service at all.
Routing `{ status: 'ok' }` through an injected service is a single-call-site
wrapper, and generating one "for consistency" is the reflex this section exists
to stop.

### The Orchestration Rule

A controller method calls **at most one collaborator**.

Two or more calls onto injected dependencies belong in the use-case service —
whether sequential, inside `Promise.all`, or in different branches. Stated as
_calls_, not `await`s, because `await Promise.all([this.a.x(), this.b.y()])` is
one `await` and two operations.

```ts
// Wrong — the controller is orchestrating.
@Post()
async create(@CurrentUser() user: User, @Body() dto: CreateOrderDto) {
  const order = await this.orders.create(user.id, dto);
  await this.payment.charge(order);
  await this.notifications.sendOrderConfirmation(order);

  return order;
}

// Right — the sequence has a name and a home.
@Post()
async create(@CurrentUser() user: User, @Body() dto: CreateOrderDto) {
  return this.createOrder.execute(user.id, dto);
}
```

`@packages/eslint-config` enforces this with a local rule. It is a detector for
known shapes, not a guarantee — see
[quality.md](quality.md#the-thin-controller-rule) for its exact scope and its
documented blind spot.

**Moving code out of the controller is not sufficient.** Dependency direction
matters too: domain code must be testable without HTTP and without a database. A
service that imports `@nestjs/common` for anything beyond `@Injectable`, `Logger`,
its exceptions, and `StreamableFile` for a file response has usually absorbed a
controller's job rather than a use case.

A streaming use case may return `StreamableFile`; opening the file belongs in
`data/`. When a response needs headers, the controller takes
`@Res({ passthrough: true })` and sets them after its one service call has
succeeded, then returns the result for Nest to send. Setting success-only headers
such as caching after that call keeps them off error responses. Without
`passthrough`, Nest stops handling the response and the handler must send it
itself.

### Repository Interfaces Only When Justified

Introduce a repository interface when at least one holds:

1. Business logic must be tested without a database.
2. More than one storage implementation exists.
3. The interface keeps Prisma types from leaking into domain code.

Otherwise inject the DB package client into a data-access service directly. Do
not add a repository interface per entity by reflex — an interface with one
implementation and one caller is a wrapper chain, not a boundary.

### Feature Folder Layout

Take only the parts a given feature needs:

```text
src/<feature>/
  <feature>.module.ts              wiring only
  <feature>.controller.ts          routes: DTO validation, then one call
  <feature>.service.ts             use-case orchestration
  <feature>-<concern>.service.ts   a concern split out of a grown service
  dto/                             request/response shapes, one DTO per file
  constants/                       defaults, examples, enums
  validators/                      custom class-validator rules
  domain/                          pure business rules, no framework imports
  data/                            query construction and row mapping
```

Feature modules sit directly under `src/`, as `src/health/` and `src/users/` do
in the backend template.

### Cross-Feature Access

Cross-feature access goes through the owning module, not around it. DI export and
TypeScript import are different mechanisms, and conflating them produces a rule
nobody can follow — injecting another feature's service _requires_ importing its
class or token. Precisely:

- The consumer imports the owning **module** and relies on what that module lists
  in `exports`.
- The consumer never re-registers another feature's provider in its own
  `providers` array. That creates a second instance and silently breaks
  request and transaction scope.
- Only providers the owning module exports may be injected. A non-exported
  provider is private even though its file is reachable on disk.
- If you want a file-level public surface, make it explicit: `<feature>/index.ts`
  re-exporting the module plus the public service classes, tokens, and types —
  named re-exports, never `export *`. For a backend this is a review rule.
  dependency-cruiser's `feature-entry-points-only` matches only paths under
  `src/features/`, which is the frontend layout; backend features sit directly
  under `src/` and are not covered. See
  [quality.md](quality.md#dependency-graph-checks).

Reference: [NestJS shared modules](https://docs.nestjs.com/modules#shared-modules).

## Database Access

- Do not put Prisma schemas or migrations inside backend apps.
- Create or reuse a database package under `packages/*`.
- Backend apps consume DB packages through package exports, for example:

```ts
import { createPrismaClient } from '@packages/db-core';
```

- Keep transaction helpers in the DB package when they are generic. Keep
  business transactions in the backend service that owns the use case.
- Declare the DB package in backend `dependencies` with `workspace:*`.

See [databases.md](databases.md).

## Environment

Backend apps read runtime config from local env files or process env.

Common variables:

```text
API_HOST=0.0.0.0
API_PORT=3000
POSTGRES_URL=postgresql://...
```

Commit `.env.example`, not `.env`. See [env.md](env.md).

## DTOs And Validation

The backend template has no validation pipe and no `class-validator` yet, so it
stays minimal. When the first DTO with validation appears, install one global
pipe in `createApp` (`src/create-app.ts`), so the runtime app and the schema
mode share it:

```ts
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  }),
);
```

- `whitelist` with `forbidNonWhitelisted` answers `400` for any property that has
  no `class-validator` decorator, so every DTO field needs one.
- `transform` with `enableImplicitConversion` turns payloads into DTO instances
  and converts primitives to the declared property type.
- Keep one DTO per file in the feature's `dto/`.
- A DTO or controller change is an API contract change; see
  [API Documentation](#api-documentation).

### Boolean Query Parameters

Query parameters are always strings. With `enableImplicitConversion`,
`@IsBoolean()` and `@Transform()` do not work on them, because
`Boolean("false")` is `true`. Accept the string and convert it explicitly in the
service:

```ts
// DTO
@ApiPropertyOptional({ type: String, enum: ['true', 'false'], default: 'false' })
@IsOptional()
@IsIn(['true', 'false'])
includeArchived?: string;

// Service
const includeArchived = query.includeArchived === 'true';
```

### Omitted Fields

The shared Nest config targets ES2023, where `useDefineForClassFields` defaults
to `true`. Every declared DTO field is then an own property of the transformed
instance, set to `undefined` when the request omitted it, so `'field' in dto` is
always true. Test "the client sent this field" with `dto.field !== undefined`.

## Error Handling And API Shape

- Use NestJS HTTP exceptions for request errors.
- Validate all external input.
- Use DTOs for request/response boundaries when endpoints become more than a
  trivial health route.
- Do not leak raw database errors or secrets to HTTP responses.
- Add exception filters or interceptors when cross-cutting behavior appears in
  multiple controllers.

## API Documentation

- Backend apps that expose an HTTP API must provide auto-generated
  OpenAPI/Swagger documentation.
- Use NestJS Swagger tooling so the API contract is generated from controllers,
  DTOs, and decorators instead of maintained by hand.
- Expose Swagger UI for visual access to the generated documentation at `/docs`
  unless a service-specific deployment constraint documents a different path.
- Update the relevant `docs/integration/` guides in the same change as external
  API or behavior changes. Describe workflows, access, errors/recovery, and
  compatibility beyond generated schemas; follow [documentation.md](documentation.md).

The backend template now implements Swagger UI at `/docs`, JSON at `/openapi.json`,
a typed HealthResponseDto and offline generation. Both runtime and schema mode use
`createApp`, `configureApi` and `createApiDocument`. SchemaModule includes real
feature HTTP modules with infrastructure providers explicitly replaced. Add new
controllers to both compositions and retain the runtime/schema parity check.

`nest-cli.json` enables the Swagger compiler plugin. Generate from compiled JS,
not tsx/ts-node, so plugin metadata is present. Decorate response/error DTOs and
provide stable operation IDs, summaries, descriptions, examples and security
semantics that the compiler cannot infer.

```sh
pnpm openapi:generate
pnpm openapi:check
```

### Public Operation IDs

Set an explicit `operationId` in every public `@ApiOperation`. The ID becomes the
SDK function name, the API reference address and the MCP tool name, so it is part
of the published contract. Renaming one is a breaking change for integrators even
when the method, path and DTOs stay the same.

- Use camelCase that starts with a verb and holds only ASCII letters and digits:
  `^[a-z][a-zA-Z0-9]*$`.
- Use `list` with a plural resource for collections (`listUsers`) and `get` with
  a singular resource for one object (`getUser`).
- Use `create`, `update` and `delete` for CRUD, and a domain verb for any other
  action (`archiveUser`).
- Name a nested resource through its owner: `listUserSessions`, not
  `listSessions`.
- Keep IDs unique after lowercasing too. The reference document ID is
  `api-<serviceId>-<lowercase operationId>`.

What is enforced: `@packages/api-contracts` rejects a missing or duplicate ID and
one that fails `^[a-zA-Z][\w-]*$`, and the docs manifest rejects document IDs that
collide without regard to case. The camelCase pattern and the verb rules are
review rules. When a handler has no explicit ID, `createApiDocument` falls back
to the method name, which turns a method rename into a contract rename.

Every `apps/backend.*` package must declare `apiContract` metadata: `kind: http`,
`serviceId` and `artifact: generated/openapi.json`, or `kind: worker` with a reason.
Other HTTP frameworks use the same metadata/scripts contract. Bundled artifacts
must use OpenAPI 3.0.x and only local `#/` references. Bundle local schema files
before validation; remote/unpinned references are rejected.

Register the service once in `apps/frontend.docs/services.ts`, with environments
and operation-to-guide IDs. Add its `package#openapi:check` dependency to the docs
generation task in `turbo.json`. Inventory validation rejects missing services,
metadata, scripts and stale task edges. Endpoint references then appear automatically.

CORS permits `DOCS_ORIGINS` (comma-separated, default `http://localhost:3002`).
Update methods/headers as the service evolves. No credentials are persisted by
Swagger UI. Keep docs origin and backend public URL configuration aligned.

## Testing

The backend template's `test` script runs two suites:

- Jest unit specs, `*.spec.ts` next to the code under `src/`. The template's spec
  tests a domain function directly; build a service with fakes rather than a
  Nest testing module unless the test needs DI.
- `node --test test/*.test.cjs` contract tests against the compiled app from
  `dist/`. They start the real HTTP app on a free port, compare responses with the
  offline OpenAPI artifact and check CORS. The template's `turbo.json` orders
  `test` after `openapi:check`, so Turbo builds and generates the artifact first;
  a filtered `pnpm --filter ... test` skips that order.

Mock external services at the boundary. For query and transaction behavior on
critical paths, prefer an integration test against a real database over mocking
query builders.

### Database Integration Tests

The backend template has no database integration setup. When a backend adds
one:

- Name the specs `*.int-spec.ts` and run them in a separate Jest project with a
  `test:integration` script, serially (`--runInBand`), so `pnpm test` stays the
  unit run.
- Read only `DATABASE_URL_TEST`, and refuse to start unless the database name
  ends in `_test`. Never fall back to the runtime URL; a missing or invalid value
  fails the run instead of skipping it.
- Before the tests, drop and recreate that database, then apply the committed
  migrations with `prisma migrate deploy`. Tests that write clean up their own
  rows or roll back, and close their clients.
- Never import `AppModule`: it starts background work such as queues and
  scheduled jobs that has nothing to do with the query under test. Build a
  minimal testing module with the providers under test.

The root `test:integration` Turbo task has `cache: false`, depends on `^build`
and passes `DATABASE_URL_TEST` through strict env mode. Run it through Turbo so
dependencies are built first:

```sh
pnpm exec turbo run test:integration --filter=@apps/backend.<name>
```

## Quality Commands

```sh
pnpm exec turbo run lint typecheck test build --filter=@apps/backend.<name>
```

## Skills

Load these local skills when working on backend code:

- `nestjs-best-practices` for NestJS modules, DI, API design, security,
  performance, and testing.
- `node` for Node.js runtime behavior, graceful shutdown, streams, profiling, and
  env handling.
- `prisma-client-api` and `prisma-cli` when backend changes touch database
  queries or migrations.
- `typescript-magician` for strict typing, generics, type guards, and compiler
  errors.

See [skills.md](skills.md).
