# label-lens

Search for clothes by what they are made of.

Online stores list the composition of each garment but rarely let you filter by it. label-lens collects products from several brands, starting with fast fashion, interprets their compositions and enables searches such as "at least 80% cotton" or "no polyester, not even in the lining".

## Status

| Piece | What it does | Status |
| --- | --- | --- |
| `packages/composition` | Turns label text into structured data | Done |
| `packages/db` | Postgres schema and migrations | To do |
| `apps/crawler` | Collects products, with one adapter per brand | To do |
| `packages/contracts` | Schemas shared by the API and the client | To do |
| `apps/api` | Read-only REST API | To do |
| `apps/web` | Client with search and filters | To do |

There is no application to start yet: for now, the project is a library with tests.

## Install

Requirements: [Node.js](https://nodejs.org) 24 and Git. pnpm runs through corepack, which ships with Node 24, so it does not need a separate install.

From the repository root:

```bash
corepack pnpm install
```

## Test

```bash
corepack pnpm test        # tests for every package
corepack pnpm typecheck   # type checking
```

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

## Languages

The app interface will be in Portuguese at first, with more languages possible later. The data is already language-neutral: materials and parts are stored as identifiers such as `cotton` and `lining`, which the client will translate for display.

## Next steps

1. `packages/db`: schema, migrations and Postgres in Docker
2. `apps/crawler`: the first brand, with around 100 products
3. `apps/api`: filter by material
4. `apps/web`: simple client
5. Second brand

## License

All rights reserved. Use, copying or distribution requires written permission: see [LICENSE](LICENSE).
