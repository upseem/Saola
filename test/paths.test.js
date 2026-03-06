import path from 'node:path';
import { describe, expect, test } from 'vitest';

const {
  getAppStatePaths,
  getBundledBinaryRelativePath,
  resolveFfmpegBinaryPath,
  resolveYtDlpBinaryPath,
} = require('../src/main/utils/paths');

describe('getBundledBinaryRelativePath', () => {
  test('returns windows executable path', () => {
    expect(getBundledBinaryRelativePath('yt-dlp', 'win32', 'x64', false)).toBe(
      path.join('win', 'x64', 'yt-dlp.exe'),
    );
  });

  test('returns unix executable path', () => {
    expect(getBundledBinaryRelativePath('yt-dlp', 'darwin', 'arm64', false)).toBe(
      path.join('mac', 'universal', 'yt-dlp'),
    );
  });

  test('returns ffmpeg path for windows', () => {
    expect(getBundledBinaryRelativePath('ffmpeg', 'win32', 'x64', false)).toBe(
      path.join('win', 'x64', 'ffmpeg.exe'),
    );
  });
});

describe('resolveYtDlpBinaryPath', () => {
  test('resolves development path from app root', () => {
    expect(
      resolveYtDlpBinaryPath({
        appPath: '/workspace/Saola',
        arch: 'arm64',
        isPackaged: false,
        platform: 'darwin',
        resourcesPath: '/Applications/Saola.app/Contents/Resources',
      }),
    ).toBe('/workspace/Saola/vendor/bin/mac/universal/yt-dlp');
  });

  test('resolves packaged path from resources folder', () => {
    expect(
      resolveYtDlpBinaryPath({
        appPath: '/workspace/Saola',
        arch: 'x64',
        isPackaged: true,
        platform: 'win32',
        resourcesPath: 'C:\\Saola\\resources',
      }),
    ).toBe(path.join('C:\\Saola\\resources', 'bin', 'yt-dlp.exe'));
  });
});

describe('resolveFfmpegBinaryPath', () => {
  test('resolves ffmpeg development path from app root', () => {
    expect(
      resolveFfmpegBinaryPath({
        appPath: '/workspace/Saola',
        arch: 'x64',
        isPackaged: false,
        platform: 'darwin',
        resourcesPath: '/Applications/Saola.app/Contents/Resources',
      }),
    ).toBe('/workspace/Saola/vendor/bin/mac/x64/ffmpeg');
  });
});

describe('getAppStatePaths', () => {
  test('builds state, log, temp and cookie paths', () => {
    expect(getAppStatePaths('/Users/chen/Library/Application Support/Saola')).toEqual({
      cookiesDir: '/Users/chen/Library/Application Support/Saola/cookies',
      logsDir: '/Users/chen/Library/Application Support/Saola/logs',
      stateFile: '/Users/chen/Library/Application Support/Saola/state.json',
      tempDir: '/Users/chen/Library/Application Support/Saola/temp',
    });
  });
});
