# label-lens

Search for clothes by what they are made of.

Online stores list the composition of each garment but rarely let you filter by it. label-lens collects products from several brands, starting with fast fashion, interprets their compositions and enables searches such as "at least 80% cotton" or "no polyester, not even in the lining".

## Status

| Piece | What it does | Status |
| --- | --- | --- |
| `packages/composition` | Turns label text into structured data | Done |
| `packages/db` | Postgres schema, migrations and saving products | Done |
| `apps/crawler` | Collects products, with one adapter per brand | To do |
| `packages/contracts` | Schemas shared by the API and the client | To do |
| `apps/api` | Read-only REST API | To do |
| `apps/web` | Client with search and filters | To do |

There is no application to start yet: for now, the project is a set of libraries with tests and a database.

## Install

Requirements: [Node.js](https://nodejs.org) 24 and Git. pnpm runs through corepack, which ships with Node 24, so it does not need a separate install. The database needs Docker, or a Postgres server of your own (tested with version 17).

From the repository root:

```bash
corepack pnpm install
```

### Database

Copy `.env.example` to `.env`, start Postgres and create the tables:

```bash
cp .env.example .env
docker compose up -d --wait
corepack pnpm db:migrate
```

Postgres listens on port 5433, so it does not clash with one already installed on port 5432. To use your own server instead, create an empty database, skip the Docker command and set `DATABASE_URL` in `.env`.

`db:migrate` applies pending migrations and copies the material dictionary into the database. Run it again after pulling changes or editing `materials.ts`.

## Test

```bash
corepack pnpm test        # tests for every package
corepack pnpm typecheck   # type checking
```

The tests do not need Docker or a running database: `packages/db` runs its migrations on an in-process Postgres (PGlite).

A single package:

```bash
corepack pnpm --filter @label-lens/composition test
```

## How it works

The crawler writes to the database, the API only reads from it, and the client only talks to the API. The component and data model diagrams are in [`architecture/architecture.puml`](architecture/architecture.puml). To view them in VS Code, use the PlantUML extension and `Alt+D`; the preview shows the diagram under the cursor.

### Composition parser

```ts
import { parseComposition } from '@label-lens/composition'

parseComposition('Exterior: 80% algodão, 20% poliéster reciclado. Forro: 100% poliéster')
```

```js
{
  parts: [
    {
      type: 'main',
      label: 'Exterior',
      materials: [
        { material: 'cotton', isRecycled: false, percentage: 80 },
        { material: 'polyester', isRecycled: true, percentage: 20 },
      ],
    },
    {
      type: 'lining',
      label: 'Forro',
      materials: [{ material: 'polyester', isRecycled: false, percentage: 100 }],
    },
  ],
  warnings: [],
}
```

- Understands Portuguese, English and Spanish.
- Separates the parts of a garment: `main`, `lining`, `filling`, `trim` and `other`.
- Never guesses. Anything it does not recognise goes into `warnings`:

| Warning | Meaning |
| --- | --- |
| `unknown-material` | The material is not in the dictionary |
| `invalid-total` | The percentages of a part do not add up to 100 (tolerance of 1) |
| `partially-recycled` | Only some of the material is recycled; it counts as not recycled |
| `no-percentages` | The text has no percentages |

To add a material or a synonym, edit [`materials.ts`](packages/composition/src/materials.ts). Part labels are in [`parts.ts`](packages/composition/src/parts.ts).

**Current limitation:** the test texts imitate common formats but do not come from real brand pages yet.

### Database

The schema is in [`schema.ts`](packages/db/src/schema.ts). After changing it, create a migration with `corepack pnpm db:generate` and apply it with `corepack pnpm db:migrate`.

`saveProduct` creates or updates a product and replaces its composition in a single transaction. Parser warnings are stored with the product, because an unrecognised material means it is not safe to claim that the garment is, for example, free of polyester.

## Languages

The app interface will be in Portuguese at first, with more languages possible later. The data is already language-neutral: materials and parts are stored as identifiers such as `cotton` and `lining`, which the client will translate for display.

## Next steps

1. `apps/crawler`: the first brand, with around 100 products
2. `apps/api`: filter by material
3. `apps/web`: simple client
4. Second brand

## License

All rights reserved. Use, copying or distribution requires written permission: see [LICENSE](LICENSE).
