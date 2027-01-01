import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { makeElf, makeManifest, makeZip, type ManifestOptions, type ZipEntry } from '../helpers/zip-samples';

const root = join(__dirname, '..', '..');
const PAGE = 16384;
const MAX_APK_MB = 112;
const MAX_AAB_MB = 76;

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'store-package-'));
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

/** Writes a package and its manifest text, runs the check and returns its result. */
function check(entries: ZipEntry[], manifest: ManifestOptions = {}, name = 'sample.apk') {
  const file = join(dir, name);
  const manifestFile = join(dir, 'manifest.xml');
  writeFileSync(file, makeZip(entries));
  writeFileSync(manifestFile, makeManifest(manifest));
  const run = spawnSync(process.execPath, [join(root, 'scripts', 'check-store-package.mjs'), '--manifest', manifestFile, file], {
    encoding: 'utf8',
  });
  return { status: run.status, output: `${run.stdout}${run.stderr}`, file };
}

const goodLibrary: ZipEntry = { name: 'lib/arm64-v8a/libgood.so', data: makeElf(PAGE), alignTo: PAGE };
const dex: ZipEntry = { name: 'classes.dex', data: Buffer.from('dex') };

describe('scripts/check-store-package.mjs', () => {
  it('T-STORE-013: a package with target level 35 fails and names the rule and the file', () => {
    const result = check([dex, goodLibrary], { targetSdk: 35 });
    expect(result.status).toBe(1);
    expect(result.output).toContain(`${result.file}: target SDK 35 is below 36`);
  });

  it('T-STORE-014: a 64-bit library aligned to 4 KB fails and names the library (zip offset, ELF header, .aab, 32-bit skipped)', () => {
    // A one byte entry in front puts the next stored library at an odd offset.
    const odd = check([{ name: 'x', data: Buffer.alloc(1) }, { name: 'lib/arm64-v8a/libzip.so', data: makeElf(PAGE) }]);
    expect(odd.status).toBe(1);
    expect(odd.output).toContain(`${odd.file}: lib/arm64-v8a/libzip.so is not 16384 byte aligned in the zip`);

    const elf = check([dex, { name: 'lib/arm64-v8a/libelf.so', data: makeElf(4096), alignTo: PAGE }]);
    expect(elf.status).toBe(1);
    expect(elf.output).toContain(`${elf.file}: lib/arm64-v8a/libelf.so has an ELF segment aligned to 4096, below 16384`);

    // An .aab library is checked by its ELF header only, and 32-bit libraries are skipped.
    const bundle = check([{ name: 'base/lib/arm64-v8a/libgood.so', data: makeElf(PAGE), deflate: true }, { name: 'x', data: Buffer.alloc(1) }], {}, 'sample.aab');
    expect(bundle.status).toBe(0);
    const bad = check([{ name: 'base/lib/arm64-v8a/libbad.so', data: makeElf(4096), deflate: true }], {}, 'sample.aab');
    expect(bad.status).toBe(1);
    expect(bad.output).toContain('base/lib/arm64-v8a/libbad.so has an ELF segment aligned to 4096');
    const thirtyTwo = check([{ name: 'lib/armeabi-v7a/libold.so', data: makeElf(4096, 32) }]);
    expect(thirtyTwo.status).toBe(0);
  });

  it('T-STORE-015: INTERNET and a permission outside the list fail and are named', () => {
    const internet = check([dex, goodLibrary], { permissions: ['android.permission.CAMERA', 'android.permission.INTERNET'] });
    expect(internet.status).toBe(1);
    expect(internet.output).toContain(`${internet.file}: android.permission.INTERNET must not be present`);

    const other = check([dex, goodLibrary], { permissions: ['android.permission.CAMERA', 'android.permission.RECORD_AUDIO'] });
    expect(other.status).toBe(1);
    expect(other.output).toContain(`${other.file}: permission not on the allow list: android.permission.RECORD_AUDIO`);

    const storage = 'android.permission.WRITE_EXTERNAL_STORAGE';
    const allowed = check([dex, goodLibrary], {
      permissions: ['android.permission.CAMERA', storage, 'io.github.jewkoh.parkinglog.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'],
      maxSdk: { [storage]: '32' },
    });
    expect(allowed.status).toBe(0);

    // Without the maximum SDK the permission would exist on Android 13 and later.
    const noMax = check([dex, goodLibrary], { permissions: ['android.permission.CAMERA', storage] });
    expect(noMax.status).toBe(1);
    expect(noMax.output).toContain(`${noMax.file}: permission ${storage} must have android:maxSdkVersion="32"`);
    const wrongMax = check([dex, goodLibrary], { permissions: [storage], maxSdk: { [storage]: '33' } });
    expect(wrongMax.status).toBe(1);
  });

  it('T-STORE-016: a version name that is not semver and a missing version code or target level fail', () => {
    const name = check([dex, goodLibrary], { versionName: '1.0' });
    expect(name.status).toBe(1);
    expect(name.output).toContain(`${name.file}: version name "1.0" is not semver`);

    const noName = check([dex, goodLibrary], { versionName: null });
    expect(noName.output).toContain(`${noName.file}: version name is missing`);

    const code = check([dex, goodLibrary], { versionCode: null });
    expect(code.status).toBe(1);
    expect(code.output).toContain(`${code.file}: version code is missing`);

    const zero = check([dex, goodLibrary], { versionCode: '0' });
    expect(zero.output).toContain(`${zero.file}: version code "0" is not a whole number of 1 or more`);

    const target = check([dex, goodLibrary], { targetSdk: null });
    expect(target.output).toContain(`${target.file}: target SDK is missing`);
  });

  it('T-STORE-017: a good sample passes, an apk of 100 MB passes, an apk above 112 MB and an aab above 76 MB fail, and a missing argument is a usage error', () => {
    const good = check([dex, goodLibrary]);
    expect(good.status).toBe(0);
    expect(good.output).toContain(`${good.file}: ok`);

    const hundred = check([dex, goodLibrary, { name: 'assets/big.bin', data: Buffer.alloc(100 * 1024 * 1024) }]);
    expect(hundred.status).toBe(0);
    expect(hundred.output).toContain(`${hundred.file}: ok`);

    const bigApk = check([dex, goodLibrary, { name: 'assets/big.bin', data: Buffer.alloc((MAX_APK_MB + 1) * 1024 * 1024) }]);
    expect(bigApk.status).toBe(1);
    expect(bigApk.output).toContain(`${bigApk.file}: size is `);
    expect(bigApk.output).toContain(`above the ${MAX_APK_MB} MB limit`);

    const bigAab = check([dex, goodLibrary, { name: 'assets/big.bin', data: Buffer.alloc((MAX_AAB_MB + 1) * 1024 * 1024) }], {}, 'sample.aab');
    expect(bigAab.status).toBe(1);
    expect(bigAab.output).toContain(`${bigAab.file}: size is `);
    expect(bigAab.output).toContain(`above the ${MAX_AAB_MB} MB limit`);

    const usage = spawnSync(process.execPath, [join(root, 'scripts', 'check-store-package.mjs')], { encoding: 'utf8' });
    expect(usage.status).toBe(2);
    expect(usage.stderr).toContain('usage');
  });

  it('T-STORE-046: the size rule line gives the measured size in MB with one decimal, and a passing file shows its size', () => {
    const good = check([dex, goodLibrary]);
    expect(good.output).toMatch(/: ok, \d+\.\d MB/);

    const bigApk = check([dex, goodLibrary, { name: 'assets/big.bin', data: Buffer.alloc((MAX_APK_MB + 1) * 1024 * 1024) }]);
    expect(bigApk.status).toBe(1);
    expect(bigApk.output).toMatch(new RegExp(`: size is 11[3-9]\\.\\d MB, above the ${MAX_APK_MB} MB limit`));

    const bigAab = check([dex, goodLibrary, { name: 'assets/big.bin', data: Buffer.alloc((MAX_AAB_MB + 1) * 1024 * 1024) }], {}, 'sample.aab');
    expect(bigAab.status).toBe(1);
    expect(bigAab.output).toMatch(new RegExp(`: size is 7[7-9]\\.\\d MB, above the ${MAX_AAB_MB} MB limit`));
  });
});
