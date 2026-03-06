import path from 'node:path';
import { describe, expect, test } from 'vitest';

const {
  getTargetVendorEntries,
  getTargetVendorRelativePaths,
  getResourcesDirectory,
} = require('../scripts/vendor-binaries.cjs');

describe('getTargetVendorEntries', () => {
  test('selects only arm64 mac binaries', () => {
    expect(getTargetVendorRelativePaths('darwin', 'arm64')).toEqual([
      path.join('mac', 'universal', 'yt-dlp'),
      path.join('mac', 'arm64', 'ffmpeg'),
    ]);
  });

  test('selects only x64 mac binaries', () => {
    expect(getTargetVendorRelativePaths('darwin', 'x64')).toEqual([
      path.join('mac', 'universal', 'yt-dlp'),
      path.join('mac', 'x64', 'ffmpeg'),
    ]);
  });

  test('selects only windows x64 binaries', () => {
    expect(getTargetVendorRelativePaths('win32', 'x64')).toEqual([
      path.join('win', 'x64', 'yt-dlp.exe'),
      path.join('win', 'x64', 'ffmpeg.exe'),
    ]);
  });

  test('maps final packaged filenames without arch folders', () => {
    expect(getTargetVendorEntries('darwin', 'arm64')).toEqual([
      {
        sourceRelativePath: path.join('mac', 'universal', 'yt-dlp'),
        targetFileName: 'yt-dlp',
      },
      {
        sourceRelativePath: path.join('mac', 'arm64', 'ffmpeg'),
        targetFileName: 'ffmpeg',
      },
    ]);
  });
});

describe('getResourcesDirectory', () => {
  test('returns macOS resources path', () => {
    expect(getResourcesDirectory('/tmp/staging', 'darwin', 'Saola')).toBe(
      path.join('/tmp/staging', 'Saola.app', 'Contents', 'Resources'),
    );
  });

  test('returns windows resources path', () => {
    expect(getResourcesDirectory('C:\\staging', 'win32', 'Saola')).toBe(
      path.join('C:\\staging', 'resources'),
    );
  });
});
