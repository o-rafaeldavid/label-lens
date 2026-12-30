# label-lens

Fashion product crawler, REST API and client for filtering by composition. Goal, status and commands: see `README.md`. Architecture and data model: see `architecture/architecture.puml`.

## Keep the documentation up to date

Update `README.md` in the same change whenever any of these change:

- the status of a package or app ("Status" table and "Next steps")
- how to install, configure, run or test
- behaviour described in the README, such as the parser warnings

Describe only what exists and has been verified; mark planned work as "To do". If the architecture or data model changes, update the `.puml` too.

## Languages

- Everything in the repository is in English: documentation, diagrams, code, comments and commit messages.
- The app interface is in Portuguese (pt-PT) at first, but must allow more languages later: keep UI text in translation files, never hardcoded in components.
- The database and API use language-neutral identifiers (`cotton`, `lining`). The client translates them for display.

## Conventions

- Use `corepack pnpm`, not `pnpm` directly: it may not be installed globally.
- Packages export TypeScript directly, with no build step. Relative imports include the `.ts` extension.
- Before calling a task done, run `corepack pnpm test` and `corepack pnpm typecheck`.

## Decisions to respect

- The crawler writes to the database, the API only reads, and the client only talks to the API.
- The parser never guesses: anything it does not recognise goes into `warnings`.
- Always store the original composition text, so it can be reprocessed without crawling again.
- "At least X%" applies to the `main` part; "without X" covers every part.
- "Without X" must not match products whose `composition_warnings` leave the composition uncertain.
- Material aliases live only in `packages/composition`; the database gets its materials from there.
- Never edit a migration that has been committed; generate a new one with `corepack pnpm db:generate`.
- The crawler respects `robots.txt` and keeps a low request rate.
