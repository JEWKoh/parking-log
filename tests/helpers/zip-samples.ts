import { deflateRawSync } from 'node:zlib';

/** Tiny zip and ELF writers for the package check tests. Not a general zip library. */

export interface ZipEntry {
  name: string;
  data: Buffer;
  /** Stored entries are the default. Deflated ones are how an .aab keeps its libraries. */
  deflate?: boolean;
  /** Pad the local header so the data starts at a multiple of this many bytes (zipalign). */
  alignTo?: number;
}

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function makeZip(entries: ZipEntry[]): Buffer {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name);
    const body = entry.deflate ? deflateRawSync(entry.data) : entry.data;
    let extra = Buffer.alloc(0);
    if (entry.alignTo) {
      const dataStart = offset + 30 + name.length;
      extra = Buffer.alloc((entry.alignTo - (dataStart % entry.alignTo)) % entry.alignTo);
    }
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(entry.deflate ? 8 : 0, 8);
    local.writeUInt32LE(crc32(entry.data), 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(entry.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(extra.length, 28);
    parts.push(local, name, extra, body);

    const header = Buffer.alloc(46);
    header.writeUInt32LE(0x02014b50, 0);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(20, 6);
    header.writeUInt16LE(entry.deflate ? 8 : 0, 10);
    header.writeUInt32LE(crc32(entry.data), 16);
    header.writeUInt32LE(body.length, 20);
    header.writeUInt32LE(entry.data.length, 24);
    header.writeUInt16LE(name.length, 28);
    header.writeUInt32LE(offset, 42);
    central.push(header, name);
    offset += local.length + name.length + extra.length + body.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, directory, end]);
}

/** A 64-bit little-endian ELF with one PT_LOAD program header of the given alignment. */
export function makeElf(align: number, bits: 32 | 64 = 64): Buffer {
  const header = bits === 64 ? 64 : 52;
  const entrySize = bits === 64 ? 56 : 32;
  const elf = Buffer.alloc(header + entrySize);
  elf.set([0x7f, 0x45, 0x4c, 0x46, bits === 64 ? 2 : 1, 1, 1]);
  if (bits === 64) {
    elf.writeBigUInt64LE(BigInt(header), 0x20);
    elf.writeUInt16LE(entrySize, 0x36);
    elf.writeUInt16LE(1, 0x38);
    elf.writeUInt32LE(1, header);
    elf.writeBigUInt64LE(BigInt(align), header + 0x30);
  } else {
    elf.writeUInt32LE(header, 0x1c);
    elf.writeUInt16LE(entrySize, 0x2a);
    elf.writeUInt16LE(1, 0x2c);
    elf.writeUInt32LE(1, header);
    elf.writeUInt32LE(align, header + 0x1c);
  }
  return elf;
}

export interface ManifestOptions {
  targetSdk?: number | null;
  versionName?: string | null;
  versionCode?: string | null;
  permissions?: string[];
}

/** Text in the shape of "apkanalyzer manifest print". */
export function makeManifest({
  targetSdk = 36,
  versionName = '1.0.0',
  versionCode = '7',
  permissions = ['android.permission.CAMERA'],
}: ManifestOptions = {}): string {
  const attributes = [
    'xmlns:android="http://schemas.android.com/apk/res/android"',
    ...(versionCode === null ? [] : [`android:versionCode="${versionCode}"`]),
    ...(versionName === null ? [] : [`android:versionName="${versionName}"`]),
    'package="io.github.jewkoh.parkinglog"',
  ];
  return [
    `<manifest ${attributes.join(' ')}>`,
    `  <uses-sdk android:minSdkVersion="24"${targetSdk === null ? '' : ` android:targetSdkVersion="${targetSdk}"`} />`,
    ...permissions.map((name) => `  <uses-permission android:name="${name}" />`),
    '  <application android:label="Parking Log" />',
    '</manifest>',
    '',
  ].join('\n');
}
