# Part 3 design: trends

Contracts, limits, constants, SQL and security rules live in SPEC.md (sections 4, 5.3, 5.5, 6.2, 10.3, 10.4). This file does not redefine them. Part 3 adds `src/features/trends`, an expiry service and repository in `src/features/parking`, one migration, the Trends tab, chips on the form and the line at the end of the parking list. It also makes the two fixes of SPEC 5.5. The test files named here are written before the code and fail until it exists.

## 1. Purpose and boundaries

| Module | Owns | Never does |
|---|---|---|
| src/features/trends | Pure scoring, ranges, bars and rankings; the trends service; the read-only `ParkingReader` and `MemoryReader`; their SQLite and fake implementations; hooks | Write, import another feature module, import Expo or a screen |
| src/features/parking | The record expiry (`ExpiryRepository`, `ExpiryService`), delete all my data with memory | Import trends. The scoring function arrives as a parameter |
| src/shared | Constants, migration 3, `PHOTO_FOLDER`, `formatShortDate`, fake data, the wiring | Business rules |
| src/screens | Trends screen and its parts, chips on the form, the list line | SQL, scoring |

## 2. Files

| File | Content |
|---|---|
| src/features/trends/types.ts | Types of section 3 |
| src/features/trends/rules.ts | `applyVisit`, `dotsOf`, `rankScores`, `trendOf`, `usualLevels`, `summarize` (pure, no imports from other features) |
| src/features/trends/rows.ts | `parseVisitRow`, `parseMemoryRow` |
| src/features/trends/service.ts | `createTrendsService({ parkings, memory, clock })` |
| src/features/trends/sqlite-reader.ts, fake-reader.ts | `createSqliteTrendsReader({ read })`, `createFakeTrendsReader(data)`, each returning `ParkingReader & MemoryReader` |
| src/features/trends/hooks.ts | `useTrendsOverview(days)`, `useUsualLevels()`, `useChips(buildingId)` |
| src/features/trends/index.ts | Types, `applyVisit`, `dotsOf`, `rankScores`, `trendOf`, `usualLevels`, `summarize`, `createTrendsService`, both readers, the hooks |
| src/features/parking/expiry-service.ts, expiry-sqlite.ts, expiry-fake.ts | `createExpiryService`, `createSqliteExpiryRepository({ write })`, `createFakeExpiryRepository(data)`; exported by `parking/index.ts` with the types of section 4 |
| src/shared/photo-folder.js, photo-folder.d.ts | `module.exports = { PHOTO_FOLDER: 'photos' };` and no import; the `.d.ts` declares `export const PHOTO_FOLDER: string;` |
| src/shared/constants.ts | `DECAY`, `FORGET_BELOW`, `MAX_SCORE`, `TOP_LEVELS`, `TOP_BUILDINGS`, `RANGE_DAYS`, `TREND_DAYS`, `MEMORY_DAYS` |
| src/shared/date.ts | `formatShortDate("2026-05-18")` returns `18 May` |
| src/shared/fake-data.ts | `FakeData.memory: { id, buildingId, zoneId, level, score, lastOn }[]` |
| src/screens/trends.tsx (+ small parts) | The Trends screen. Route: `src/app/(tabs)/trends.tsx` |
| eslint-rules/index.js | New rule `trends-stay-read-only`, set in eslint.config.js |

## 3. Trends types and functions

```ts
interface LevelKey { zoneId: string | null; level: string }       // a zone and a level text are one key
interface Visit extends LevelKey { parkedOn: string }
interface LevelScore extends LevelKey { score: number; lastOn: string }
type Trend = 'up' | 'down' | 'same';
interface LevelLine extends LevelScore { dots: number; trend: Trend | null }

applyVisit(scores: readonly LevelScore[], visit: Visit): LevelScore[]
//  every score * DECAY, key of the visit + 1 (lastOn = parkedOn), capped at MAX_SCORE, drops scores < FORGET_BELOW; the used level is first in the result; input untouched
dotsOf(score: number): number                    // ceil(score - 1e-9) clamped to 1..5
rankScores(scores): LevelScore[]                 // score desc, then lastOn desc, stable
trendOf(visits: readonly Visit[], key: LevelKey, today: string): Trend | null
//  last = parkedOn in [today-27, today], before = [today-55, today-28]; null when both are 0
usualLevels(memory: readonly LevelScore[], visits: readonly Visit[], today: string, limit = TOP_LEVELS): LevelLine[]
//  start from memory, applyVisit for each visit in the order given (oldest first), rank, take limit, add dots and trend
interface RangeVisit { buildingId: string; buildingName: string; isHome: boolean; parkedOn: string }
interface WeekBar { start: string; end: string; count: number }
interface BuildingCount { buildingId: string; name: string; isHome: boolean; count: number }
summarize(visits: readonly RangeVisit[], today: string, days: number): { total: number; buildingCount: number; weeks: WeekBar[]; topBuildings: BuildingCount[] }
//  range = [today-(days-1), today]; weeks = days / 7 blocks, block i starts at today-(days-1)+7i, the last ends today; top = TOP_BUILDINGS by count, then name (lower case) ascending

interface VisitRecord extends RangeVisit { id: string; zoneId: string | null; zoneName: string | null; level: string; createdAt: string }
interface MemoryRecord { buildingId: string; buildingName: string; isHome: boolean; zoneId: string | null; zoneName: string | null; level: string; score: number; lastOn: string }
interface ParkingReader { listVisits(): Promise<VisitRecord[]> }   // oldest first: parked_on, then created_at; no lot number
interface MemoryReader { listMemory(): Promise<MemoryRecord[]> }

interface TrendsOverview { days: number; from: string; to: string; total; buildingCount; weeks; topBuildings }
interface UsualLevel extends LevelLine { zoneName: string | null }
interface BuildingCard { buildingId: string; name: string; isHome: boolean; lastUsedOn: string; levels: UsualLevel[] }
interface LevelChip { zoneId: string | null; zoneName: string | null; level: string }
interface TrendsService {
  overview(days: number): Promise<TrendsOverview>;   // days must be an entry of RANGE_DAYS, else E_VALIDATION
  usualLevels(): Promise<BuildingCard[]>;            // Home first, then lastUsedOn desc, then name; buildings with a visit or a memory only
  chips(buildingId: string): Promise<LevelChip[]>;   // the levels of that card, [] when there is none
}
```

Cards and chips start from the memory rows of a building and apply its records (oldest first). Nothing is written. The service takes today from `clock.now()` through `toLocalDate`. Row ids and lot numbers never reach a card. Ties on one date keep the order of the list given: the reader sorts visits by date and time added, and a later visit moves its level to the front.

## 4. Expiry (in the parking module)

```ts
interface ExpiredVisit { zoneId: string | null; level: string; parkedOn: string }
interface ScoreRow { zoneId: string | null; level: string; score: number; lastOn: string }
type ApplyVisit = (scores: readonly ScoreRow[], visit: ExpiredVisit) => ScoreRow[];   // trends' applyVisit fits
interface ExpiredRecords { count: number; fileNames: string[] }                        // file names in record, then position order

interface ExpiryRepository {
  /** One transaction. A record expires when parked_on < cutoff, except the most recent parking (parked_on, created_at). Oldest first:
   *  read the building's memory, apply(scores, visit), replace the building's memory rows, delete the record (its photo rows go by cascade).
   *  A throw from apply or the database rolls everything back. After the commit, when count > 0: wal_checkpoint(TRUNCATE) (throws when it stays busy). */
  expire(cutoff: string, apply: ApplyVisit): Promise<ExpiredRecords>;
  /** Deletes all memory rows of every building whose newest last_on and newest saved parked_on are both before cutoff. Checkpoints when rows were deleted. Returns the rows deleted. */
  forgetMemoryBefore(cutoff: string): Promise<number>;
}
interface ExpiryService { cleanUp(): Promise<{ expired: number; forgotten: number }> }
createExpiryService({ repository, photoStore, clock, apply })
//  today = toLocalDate(clock.now()); expire(addDays(today, -RECORD_DAYS), apply); then forgetMemoryBefore(addDays(today, -MEMORY_DAYS));
//  then photoStore.remove for each file name, each caught on its own; a failed expire rejects before any file is touched
```

`createSqliteExpiryRepository({ write })` uses constant SQL with bound values and a memory id made from building, zone and level. `createFakeExpiryRepository(data)` copies the fake data before it starts and puts the copy back on any throw. `deleteBuilding` and `deleteZone` of the fake building repository remove the memory rows, as the foreign keys do in SQLite. `deleteAllData` runs `DELETE FROM building_memory` first inside its transaction.

## 5. SQL and migration 3

Migration 3 is the SQL of SPEC.md 5.3, copied without change into `MIGRATIONS` (T-DB-040 compares them). Trends read with:

- visits: `parking p JOIN building b LEFT JOIN building_zone z ORDER BY p.parked_on, p.created_at` on the `read` connection.
- memory: `building_memory m JOIN building b LEFT JOIN building_zone z ORDER BY m.last_on DESC, m.level` on the `read` connection.

Row parsers (`rows.ts`) use `src/shared/row.ts` helpers and throw on a bad value (T-DB-047). Row field names: `id, building_id, building_name, is_home, zone_id, zone_name, level, parked_on, created_at` for a visit and `building_id, building_name, is_home, zone_id, zone_name, level, score, last_on` for memory.

## 6. Wiring

`AppServices` gains `trends: TrendsService` and `expiry: ExpiryService`. `openAppServices` builds the reader from `databases.read`, the expiry repository from `databases.write` and the expiry service with `applyVisit` from the trends index. The parking list starts `expiry.cleanUp()` next to the photo clean-up (after its first list, once) and reloads the list when `expired > 0`. A failing clean-up is not shown to the user.

## 7. Screens

Trends screen contract (the test `tests/screens/trends.test.tsx` repeats it in its header):

- Header "Trends". Radios "4 weeks" and "8 weeks" built from `RANGE_DAYS` (role radio, `accessibilityState.checked`, at least 48 dp high, label equal to the text).
- Figures with labels `Total parkings: <n>` and `Different buildings: <n>`.
- `week-chart` with one `week-bar` per block. A bar has the label `Week from <formatDisplayDate(start)>, <n> parkings` (`1 parking`), the count and `formatShortDate(start)` as text, and a child `week-bar-fill` with the accent colour (`divider` when the count is 0) and a height of count over the largest count times `barMaxHeight` (never below `barMinHeight`). With more than 4 bars the minimum column width is `barNarrowWidth` times the font scale, the gap is 4 dp and the day and month are two texts. `onContentSizeChange` scrolls to the end, which does nothing when the chart fits.
- Heading "Most used buildings" and rows `top-building` labelled `<name>, <n> parkings` (`1 parking`) and `, Home` for Home. Names wrap in full.
- Heading "Where you usually park", `usual-card` per building (first text is the name), `usual-line` per level, at least 48 dp high, labelled `<[Zone, ]Level text>, strength <n> of 5[, trend up|down|same]`, five dots (`dot-on` filled `dotOn`, `dot-off` with a `dotOff` border), and for a trend an arrow and the word Up, Down or Same. The level text is `describeLevel(level)` of the parking module, so numbered levels read "Level 3A".
- Empty range: `No parkings in the last <4|8> weeks.` in place of figures, chart and building list. Loading: `Loading trends`. Error: an alert with `Trends could not be loaded.` and a button `Try again`.
- Theme tokens only (`src/shared/theme`), new tokens `barMaxHeight`, `barMinHeight`, `barNarrowWidth`, `dot`, `meterHeight`, `trendWidth` (UIUX.md section 9).

Chips on the form: after a building is set, `useChips(buildingId)` loads the chips. They sit below the Building dropdown under the caption `Usual here`. A chip has the testID `chip`, role button, the label `Use <[Zone, ]Level text>`, the same words as visible text and a height of at least 48 dp. A press sets zone and level through the same state functions the dropdowns use and touches nothing else. Choosing another building clears zone, level and lot as before and loads the chips of the new building.

The parking list adds the footer `Records are kept for 60 days.` (caption type, `textMuted`, not a button) when there is at least one parking.

## 8. The two fixes of SPEC 5.5

- `createCameraPort(mark).recoverPending`: the `catch` calls `mark.clear()` before it returns `[]`.
- `src/shared/photo-folder.js` holds `PHOTO_FOLDER`. `photoDirectory()` is `new Directory(Paths.document, PHOTO_FOLDER).uri` and the plugin writes `path="${PHOTO_FOLDER}"` in the device-transfer rule. The plugin imports it by a relative path. The Expo config loader runs plugins as plain Node and does not resolve `.ts` files, so the file is CommonJS `.js` with no import; `photo-folder.d.ts` gives TypeScript the type. T-FIX-006 loads the plugin in a child Node process.

## 9. Test map

| File | Tests | Runs against |
|---|---|---|
| tests/unit/trends-rules.test.ts | T-SCORE-001..019, T-TREND-003..006, 008..014 | pure functions |
| tests/contract/trends.contract.ts, trends.contract.test.ts, trends-harness.ts | T-TREND-019, 020, T-EXP-001, 003, 004, 005, 010, 014, 019, 020, T-ARC-011, 012 | SQLite and fake |
| tests/services/trends-service.test.ts | T-TREND-007, 015..018, T-CHIP-001, 002, 004 | SQLite and fake |
| tests/services/expiry-service.test.ts | T-EXP-002, 006..009, 011..013, 018 | SQLite and fake |
| tests/services/delete-all-memory.test.ts | T-DATA-020, 021 | SQLite |
| tests/contract/trends-migration.test.ts | T-DB-040..047 | node:sqlite |
| tests/contract/trends-security.test.ts | T-SEC-050..054 | SQLite and fake |
| tests/config/trends-config.test.ts | T-SEC-055 | config and package.json |
| tests/adapter/camera-mark.test.ts, photo-folder.test.ts | T-FIX-001..006 | mocked Expo packages |
| tests/lint/trends-rules.test.ts | T-ARC-010, 013 | ESLint |
| tests/scripts/trends-flow.test.ts | T-CI-030 | .maestro/main-flow.yaml |
| tests/screens/trends-tab.test.tsx, trends.test.tsx | T-TREND-001, 002, 021..029, T-UI-020..026, 028 | fake services |
| tests/screens/tabs-layout.test.tsx | T-UI-027 | router mock |
| tests/screens/chips.test.tsx | T-CHIP-003, 005..008 | fake services |
| tests/screens/records-kept.test.tsx | T-EXP-015..017 | fake services |
| tests/helpers/trends-app.ts | none | helper: `createFakeTrendsApp`, `createSqliteTrendsApp` |

The scenario IDs of each T-ID are in requirements.md.
