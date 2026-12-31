# DECISIONS.md

Each entry has three lines: what was decided, the options, and why it won (order: security, correctness, smaller change, lower cost, simplicity). Part 4 adds the dated store-rule links here.

### D-01: No microservices in the MVP
- Decided: one app with a local store and no server.
- Options: local only; a small backup service now.
- Why: the app works offline and a server would add accounts, network permission and data collection; Part 5 stays on request only (security, smaller change).

### D-02: expo-sqlite for storage
- Decided: `expo-sqlite` 58.0.20, opened only in `src/shared/db`.
- Options: expo-sqlite; AsyncStorage; a file of JSON.
- Why: real constraints (STRICT, foreign keys, unique indexes, transactions) enforce the rules in the database, and it ships with Expo (correctness, security).

### D-03: node:sqlite for SQL tests
- Decided: tests run the real SQL on `node:sqlite` behind the same small `Database` interface.
- Options: node:sqlite; mocked SQL; a WASM SQLite package.
- Why: Node 22 or newer includes it, so real SQL runs with no new dependency and the same file format can be searched for deleted text (correctness, smaller change).

### D-04: No chart, date or state library
- Decided: charts use plain views, dates use small pure functions, state uses React hooks and context.
- Options: a chart library; a date library; a state library; none.
- Why: the app needs two bar rows and a few date sums, and each library adds supply-chain risk and size (security, smaller change).

### D-05: No icon package
- Decided: the few icons are small shared components drawn with plain views.
- Options: an icon package; emoji; drawn views.
- Why: about eight shapes do not justify a dependency, and emoji vary by phone and read badly to screen readers (security, simplicity).

### D-06: expo-crypto for UUIDs
- Decided: add `expo-crypto` (exact version, same SDK line) when the ID generator is built, behind the injected `IdGenerator`.
- Options: expo-crypto `randomUUID`; `crypto.randomUUID` if Hermes provides it; a hand-made generator.
- Why: platform crypto is the rule and a hand-made generator is a risk; the package is first party and small (security). If the runtime already has `crypto.randomUUID`, the package is not added.

### D-07: Direct dependencies and reasons
- Decided: expo, expo-router, expo-linking, expo-constants, expo-splash-screen, expo-status-bar, expo-system-ui, react-native-safe-area-context and react-native-screens come from the Expo Router template; expo-sqlite is D-02.
- Options: keep what Expo Router needs; remove more.
- Why: Expo Router requires them for tabs, links and safe areas, and every other template package was removed (smaller change). Dev tools: jest-expo, Jest 29, Testing Library v14, TypeScript and ESLint with the Expo config, as the spec fixes.

### D-08: react-dom override
- Decided: `overrides: { react-dom: 19.3.0 }` and no web support.
- Options: add react-dom as a direct dependency; override only; drop expo-router.
- Why: expo-router's peer chain asks for react-dom; the override keeps it transitive and pinned, and nothing renders on the web (smaller change).

### D-09: Two database connections
- Decided: a write connection for repositories and a `query_only` connection for lists and trends.
- Options: one connection; two connections.
- Why: a read-only code path cannot write even by mistake, and trends can depend on a read-only interface (security).

### D-10: Migrations edited in place until the first store release
- Decided: while no store build exists a migration changes directly when the spec changes it; after release it is never edited.
- Options: add a new migration for each change; edit in place.
- Why: nothing is installed outside the test builds, and the spec wants three clean migrations (smaller change).

### D-11: Part 1 shortcuts
- Decided: sheets use the built-in `Modal`; dates use previous and next buttons; no animation library; an in-memory fake sits beside the SQLite repository.
- Options: libraries for sheets, date pickers and animation; built-in parts.
- Why: the spec forbids a date picker library and the built-in parts meet the needs (simplicity, smaller change).

### D-12: Record expiry ships in Part 3
- Decided: Part 1 keeps records, enforces the 60-day window on new and changed dates and shows no "Records are kept for 60 days." line.
- Options: expire in Part 1; expire with memory in Part 3.
- Why: expiry must update stored memory in the same transaction, and the memory table arrives in migration 3; deleting records earlier would lose that history (correctness).

### D-13: An old date stays on edit
- Decided: editing a parking whose date is unchanged accepts a date older than 60 days.
- Options: always validate the date; validate only changed dates.
- Why: without expiry in Part 1 an old record could not be edited at all, for example to fix a typo in the lot number (correctness).

### D-14: Neutral cover for the app switcher
- Decided: a small `AppState` listener shows a plain cover when the app is not active; no screenshot blocking.
- Options: block screen capture (a flag or package); cover; nothing.
- Why: the spec keeps the user's own screenshots working and forbids extra risk; the cover needs no dependency, but the OS snapshot timing makes it best effort (security, simplicity).

### D-15: INTERNET blocked outside development builds
- Decided: the config plugin blocks `android.permission.INTERNET` unless the environment variable `PARKING_LOG_DEV_BUILD` is `1`.
- Options: always allow; always block; block unless a dev build.
- Why: Metro needs the permission in development, while a release has no network use and CI checks the APK (security).

### D-16: Name matching uses SQLite NOCASE
- Decided: building and zone names use `COLLATE NOCASE`, plus trimming and single spaces in the service.
- Options: NOCASE (ASCII case only); a custom collation; a normalised copy of the name.
- Why: it is built in and matches the spec SQL; non-ASCII capitals such as "É" and "é" are treated as different names, which is listed in known limitations (smaller change, simplicity).

### D-17: Test-only APK key before Part 4
- Decided: release builds in CI use Expo's public debug key and are named `parking-log-test.apk`.
- Options: generate a key in CI; use the public debug key; wait for Part 4.
- Why: the spec forbids creating or committing a key, and the public key marks the build as test only (security).
