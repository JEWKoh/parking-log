# How it fits together

- `src/app` holds the routes. Each route wraps a screen from `src/screens`.
- `src/features/buildings`, `src/features/parking` and `src/features/photos` hold the rules, the services and two repositories each: one on SQLite and one in memory. Both repositories pass the same test suite. The photo files have a file store and an in-memory store with one test suite too.
- `src/features/trends` holds the scoring rules and the Trends service. It reads through a read-only interface and cannot write. Level scores of expired records are kept per building for 180 days after the last visit; the scores of the records you still have are worked out when you look and never saved.
- Only `src/features/photos/adapters.ts` imports the camera, picker, image and file packages. A lint rule enforces this.
- `src/shared` holds the database layer, the clock, the id generator, the theme and the common components.
- A feature is used only through its `index.ts`. A lint rule enforces this.
- There are two database connections. Repositories write on one. Lists read on a second connection that cannot write.

Other folders: `plugins` (Android config plugin for backup rules and manifest settings), `eslint-rules` (project lint rules), `tests` (Jest tests and helpers), `scripts` (repository checks, package check and icon generator), `store` (store listing text, data answers, store icons, screenshots notes).

Design documents: [SPEC.md](../SPEC.md), [UIUX.md](../UIUX.md), [DECISIONS.md](../DECISIONS.md), [SECURITY.md](../SECURITY.md).
