/** Every limit is named here once. Code and tests import these, never a copy. */
export const BUILDING_NAME_MAX = 80;
export const ZONE_NAME_MAX = 30;
export const LEVEL_MAX = 20;
export const LOT_MAX = 20;
export const RECORD_DAYS = 60;
export const RECENT_LEVELS = 5;
export const OPEN_AIR = 'OPEN_AIR';
export const MAX_PHOTOS = 3;
export const PHOTO_DAYS = 30;
export const PHOTO_MAX_SIDE = 1600;
export const PHOTO_QUALITY = 0.7;
/** Memory score of a level: each visit multiplies every score at the building by DECAY, then adds 1 to the level used. */
export const DECAY = 0.8;
export const FORGET_BELOW = 0.5;
export const MAX_SCORE = 5;
export const TOP_LEVELS = 3;
export const TOP_BUILDINGS = 5;
/** The ranges of the Trends tab in days including today. One list: a new range is a new entry. */
export const RANGE_DAYS: readonly number[] = [28, 56];
/** A level's trend compares this many days with the same number before them. */
export const TREND_DAYS = 28;
/** Stored memory of a building is deleted when its last visit is older than this. */
export const MEMORY_DAYS = 180;
/** Content of a screen is at most this wide (dp) and centred, so a tablet shows the phone layout (F-STORE-03). */
export const MAX_CONTENT_WIDTH = 640;
/** The privacy policy page (docs/privacy, published by .github/workflows/pages.yml). The only place the address is written (F-STORE-13). */
export const POLICY_URL = 'https://jewkoh.github.io/parking-log/privacy/';
