import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { PNG } from 'pngjs';

import makeConfig from '../../app.config';
import appJson from '../../app.json';

const root = join(__dirname, '..', '..');

function text(path: string): string {
  const file = join(root, path);
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
}

/** The body of each "### Heading" under one "## Group" heading of a markdown file. */
function sections(markdown: string, group: string): Record<string, string> {
  const start = markdown.indexOf(`\n## ${group}\n`);
  if (start < 0) return {};
  const rest = markdown.slice(start + 1);
  const end = rest.slice(3).search(/^## /m);
  const body = end < 0 ? rest : rest.slice(0, end + 3);
  const result: Record<string, string> = {};
  for (const part of body.split(/^### /m).slice(1)) {
    const [heading = '', ...lines] = part.split('\n');
    result[heading.trim()] = lines.join('\n').trim();
  }
  return result;
}

/** Characters as a person counts them, and bytes as Apple counts the keywords. */
const chars = (value: string) => [...value].length;
const bytes = (value: string) => Buffer.byteLength(value, 'utf8');

const listing = text('store/listing.md');
const play = sections(listing, 'Google Play');
const apple = sections(listing, 'App Store');

describe('store/listing.md (F-STORE-10)', () => {
  it('T-STORE-028: every Play and App Store field exists and is within its limit', () => {
    const limits: [Record<string, string>, string, number, (v: string) => number][] = [
      [play, 'Name', 30, chars],
      [play, 'Short description', 80, chars],
      [play, 'Full description', 4000, chars],
      [apple, 'Name', 30, chars],
      [apple, 'Subtitle', 30, chars],
      [apple, 'Promotional text', 170, chars],
      [apple, 'Description', 4000, chars],
      [apple, 'Keywords', 100, bytes],
      [apple, "What's new", 4000, chars],
    ];
    for (const [group, field, limit, count] of limits) {
      const value = group[field] ?? '';
      expect({ field, empty: value === '' }).toEqual({ field, empty: false });
      expect({ field, within: count(value) <= limit }).toEqual({ field, within: true });
    }
    expect(play.Name).toBe('Parking Log');
  });

  it('T-STORE-029: it has a category, release notes and age rating answers and claims no certification or audit', () => {
    expect(listing).toMatch(/^## Category\n/m);
    expect(listing).toMatch(/^## Release notes\n/m);
    expect(listing).toMatch(/^## Age rating\n/m);
    expect(listing.split(/^## Category\n/m)[1]?.split(/^## /m)[0]?.trim().length).toBeGreaterThan(0);
    expect(listing.split(/^## Release notes\n/m)[1]?.split(/^## /m)[0]?.trim().length).toBeGreaterThan(0);
    expect(listing.split(/^## Age rating\n/m)[1]?.split(/^## /m)[0]).toMatch(/camera/i);
    expect(listing).not.toMatch(/certified|audited|fully secure|unhackable|bank-grade|military|guarantee/i);
    expect(listing).not.toMatch(/\u2014/);
    // iOS has no system block on network use, so the iPhone text claims the app's own code only.
    const noNetwork = listing.split('\n').filter((line) => /no network/i.test(line));
    expect(noNetwork.length).toBeGreaterThanOrEqual(2);
    expect(noNetwork.filter((line) => /no network access/i.test(line))).toHaveLength(1);
    expect(listing).toMatch(/Everything stays on your iPhone\..*own code makes no network request/);
  });
});

const permissions = (makeConfig({ config: appJson.expo as never }).android?.permissions ?? []).slice().sort();
const dataSafety = text('store/data-safety.md');
const appPrivacy = text('store/app-privacy.md');
const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };

describe('data safety and App Privacy answers (F-STORE-11)', () => {
  it('T-STORE-030: both say nothing is collected or shared, name the phone backup and list exactly the config permissions', () => {
    for (const file of [dataSafety, appPrivacy]) {
      expect(file).toMatch(/The developer collects no data and shares no data\./);
      expect(file).toMatch(/backup/i);
      expect(file).toMatch(/camera/i);
      expect(file).toMatch(/gallery|photo library/i);
    }
    const listed = [...new Set(dataSafety.match(/android\.permission\.[A-Z_]+/g) ?? [])].sort();
    expect(listed).toEqual(permissions);
    expect(permissions).toEqual(['android.permission.CAMERA', 'android.permission.WRITE_EXTERNAL_STORAGE']);
    // Android cloud backup holds the database folder only, photos are not in it (SECURITY section 3).
    expect(dataSafety).not.toMatch(/records and photos/i);
    expect(dataSafety).toMatch(/database folder/i);
    expect(dataSafety).toMatch(/photos are not in the cloud backup/i);
    expect(dataSafety).not.toMatch(/None sends data/);
    // The iOS texts name the keys that the config produces, and no read access.
    expect(appPrivacy).toContain('NSCameraUsageDescription');
    expect(appPrivacy).toContain('NSPhotoLibraryAddUsageDescription');
    expect(appPrivacy).not.toMatch(/NSPhotoLibraryUsageDescription(?! is not)/);
    expect(appPrivacy).toMatch(/NSPrivacyTracking.{0,40}false/s);
  });

  it('T-STORE-031: every dependency of package.json has a table row that says none is known to send data', () => {
    for (const name of Object.keys(packageJson.dependencies)) {
      const row = dataSafety.split('\n').find((line) => line.startsWith(`| \`${name}\` |`));
      expect({ name, row: row !== undefined }).toEqual({ name, row: true });
      expect(row).toMatch(/\|\s*None known\b[^|]*\|\s*$/);
    }
  });
});

describe('the privacy policy page (F-STORE-12)', () => {
  const html = text('docs/privacy/index.html');
  const plain = html
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');

  it('T-STORE-032: it holds each statement of F-STORE-12 R1 and is a plain page with light and dark colours', () => {
    const statements: RegExp[] = [
      /stored only on your phone/i,
      /phone'?s own backup/i,
      /photos? (is|are) deleted after 30 days/i,
      /records? (is|are) deleted after 60 days/i,
      /strength score/i,
      /180 days after (the|your) last visit/i,
      /Delete all my data/,
      /camera/i,
      /saves? (the )?photos? (you take )?to your gallery/i,
      /choose (a )?photos? from your gallery/i,
      /cannot browse or delete/i,
    ];
    for (const statement of statements) expect({ statement: String(statement), found: statement.test(plain) }).toEqual({ statement: String(statement), found: true });
    // iOS has no system block on network use, so the page claims the app's own code only.
    expect(plain).not.toMatch(/no network access/i);
    expect(plain).toMatch(/own code makes no network request/i);
    expect(html).toContain('href="https://github.com/JEWKoh/parking-log/issues"');
    expect(html).toMatch(/<html lang="en"/);
    expect(html).toMatch(/<meta name="viewport"/);
    expect(html).toMatch(/<title>[^<]*Privacy[^<]*<\/title>/);
    expect(html).toMatch(/prefers-color-scheme:\s*dark/);
    expect(html).toMatch(/font-family:\s*system-ui/);
    expect(html).not.toMatch(/<script|<img|<iframe|<link|@import|url\(|https?:\/\/(?!github\.com\/JEWKoh\/parking-log)/);
  });

  it('T-STORE-033: pages.yml publishes docs/privacy with pinned actions and only the three Pages permissions', () => {
    const workflow = text('.github/workflows/pages.yml').replace(/^\s*#.*\n/gm, '');
    expect(workflow).not.toBe('');
    expect(workflow).toMatch(/^on:\n\s+push:\n\s+branches: \[main\]\n\s+paths:\n\s+- docs\/privacy\/\*\*\n\s+workflow_dispatch:/m);
    expect(workflow).toMatch(/^permissions:\n\s+contents: read\n\s+pages: write\n\s+id-token: write\s*\n/m);
    // The page is served at <site>/privacy/ (POLICY_URL), so it is copied into a folder of that name.
    expect(workflow).toContain('cp -r docs/privacy _site/privacy');
    expect(workflow).toContain('path: _site');
    expect(workflow).toMatch(/environment:\n\s+name: github-pages/);
    expect(workflow).not.toMatch(/secrets\./);
    const uses = [...workflow.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)].map((m) => m[1]!);
    expect(uses.length).toBeGreaterThanOrEqual(3);
    for (const action of uses) expect({ action, pinned: /@[0-9a-f]{40}$/.test(action) }).toEqual({ action, pinned: true });
  });
});

describe('icons and screenshots (F-STORE-14)', () => {
  function decode(path: string) {
    const buffer = readFileSync(join(root, path));
    return { png: PNG.sync.read(buffer), colorType: buffer[25] as number };
  }

  it('T-STORE-036: the Play icon is 512 square and the App Store icon is 1024 square without alpha, from the existing art', () => {
    const playIcon = decode('store/icons/play-512.png');
    expect([playIcon.png.width, playIcon.png.height]).toEqual([512, 512]);
    for (let i = 3; i < playIcon.png.data.length; i += 4) {
      if (playIcon.png.data[i] !== 255) throw new Error('The Play icon has a transparent pixel');
    }
    const store = decode('store/icons/appstore-1024.png');
    expect([store.png.width, store.png.height]).toEqual([1024, 1024]);
    // Colour type 2 is RGB: the file has no alpha channel at all.
    expect(store.colorType).toBe(2);
    // The same pixels as assets/icon.png: nothing is redrawn or recoloured.
    const source = decode('assets/icon.png').png;
    for (let i = 0; i < source.data.length; i += 4) {
      if (source.data[i] !== store.png.data[i] || source.data[i + 1] !== store.png.data[i + 1] || source.data[i + 2] !== store.png.data[i + 2]) {
        throw new Error(`The App Store icon differs from assets/icon.png at byte ${i}`);
      }
    }
    // The script adds no colour of its own.
    const colours = new Set((text('scripts/make-icons.mjs').match(/#[0-9A-Fa-f]{6}\b/g) ?? []).map((c) => c.toUpperCase()));
    expect([...colours].sort()).toEqual(['#000000', '#0B1F4D', '#2563EB', '#7A7A7A', '#A9C1F5', '#BDBDBD', '#E29A0B', '#FFC233', '#FFFFFF']);
  });

  it('T-STORE-045: the Play feature graphic is 1024 by 500 without alpha, on the blue of the icon', () => {
    const { png, colorType } = decode('store/icons/play-feature-1024x500.png');
    expect([png.width, png.height, colorType]).toEqual([1024, 500, 2]);
    expect([...png.data.subarray(0, 3)]).toEqual([0x25, 0x63, 0xeb]);
    expect(text('STORE-CHECKLIST.md')).toContain('store/icons/play-feature-1024x500.png');
  });

  it('T-STORE-037: every screenshot is a real phone size PNG without alpha and the README lists what is missing', () => {
    const folder = join(root, 'store', 'screenshots');
    const readme = text('store/screenshots/README.md');
    expect(readme).toMatch(/^## Missing\n/m);
    expect(readme).toMatch(/Real screenshots only|no mock-ups/i);
    const files = existsSync(folder) ? readdirSync(folder).filter((name) => name.toLowerCase().endsWith('.png')) : [];
    for (const name of files) {
      const buffer = readFileSync(join(folder, name));
      const { width, height } = PNG.sync.read(buffer);
      const [short, long] = [Math.min(width, height), Math.max(width, height)];
      expect({ name, ok: short >= 320 && long <= 3840 && long <= 2.3 * short }).toEqual({ name, ok: true });
      expect({ name, alpha: [4, 6].includes(buffer[25] as number) }).toEqual({ name, alpha: false });
    }
    if (files.length < 2) expect(readme).toMatch(/not (yet )?(taken|done|run)/i);
  });
});

describe('owner checklist and release runbook (F-STORE-15)', () => {
  it('T-STORE-038: the checklist names every secret of store-release.yml, the environment store and the Pages source', () => {
    const checklist = text('STORE-CHECKLIST.md');
    const workflow = text('.github/workflows/store-release.yml');
    const secrets = [...new Set([...workflow.matchAll(/secrets\.([A-Z][A-Z_0-9]*)/g)].map((m) => m[1]!).filter((name) => name !== 'GITHUB_TOKEN'))].sort();
    expect(secrets.length).toBe(8);
    for (const name of secrets) expect({ name, named: checklist.includes(`\`${name}\``) }).toEqual({ name, named: true });
    // No secret in the checklist that the workflow does not read.
    const named = [...new Set(checklist.match(/`(?:ANDROID|APPLE)_[A-Z_0-9]+`/g) ?? [])].map((s) => s.slice(1, -1)).sort();
    expect(named).toEqual(secrets);
    expect(checklist).toMatch(/environment `store`/);
    expect(checklist).toMatch(/Pages/);
    expect(checklist).toMatch(/GitHub Actions/);
    expect(checklist).not.toMatch(/\u2014/);
  });

  it('T-STORE-039: the runbook has nine numbered checks with a status and no number for a check that did not run', () => {
    const rows = text('docs/release-tests.md')
      .split('\n')
      .filter((line) => /^\|\s*\d+\s*\|/.test(line))
      .map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()));
    expect(rows.map((row) => row[0])).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
    for (const [number, check, status, result] of rows) {
      expect({ number, status: ['run', 'not run'].includes(status ?? '') }).toEqual({ number, status: true });
      expect((check ?? '').length).toBeGreaterThan(5);
      if (status === 'not run') expect({ number, result }).toEqual({ number, result: expect.not.stringMatching(/\d/) });
    }
  });
});
