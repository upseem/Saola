import { describe, expect, test } from 'vitest';

const {
  normalizeSettings,
  validateDownloadRequest,
  validateMediaUrl,
} = require('../src/shared/validators');

describe('validateMediaUrl', () => {
  test('accepts http and https URLs', () => {
    expect(validateMediaUrl('https://example.com/watch?v=1')).toBe(true);
    expect(validateMediaUrl('http://example.com/audio')).toBe(true);
  });

  test('rejects empty and malformed URLs', () => {
    expect(validateMediaUrl('')).toBe(false);
    expect(validateMediaUrl('example.com/no-protocol')).toBe(false);
  });
});

describe('validateDownloadRequest', () => {
  test('returns normalized request for valid video download', () => {
    expect(
      validateDownloadRequest({
        url: 'https://example.com/watch?v=1',
        mode: 'video',
        directory: '/tmp/Downloads',
        formatId: '137+140',
        includeSubtitles: true,
      }),
    ).toEqual({
      directory: '/tmp/Downloads',
      formatId: '137+140',
      formatSelection: null,
      includeMetadata: false,
      includeSubtitles: true,
      includeThumbnail: false,
      mode: 'video',
      title: '',
      url: 'https://example.com/watch?v=1',
    });
  });

  test('throws when required fields are missing', () => {
    expect(() => validateDownloadRequest({ url: '', mode: 'video' })).toThrow(
      '请输入有效的媒体链接',
    );
    expect(() =>
      validateDownloadRequest({
        url: 'https://example.com/watch?v=1',
        mode: 'unknown',
        directory: '/tmp',
      }),
    ).toThrow('下载类型无效');
  });
});

describe('normalizeSettings', () => {
  test('fills defaults and clamps concurrency', () => {
    expect(
      normalizeSettings({
        defaultDirectory: '/tmp/Downloads',
        maxConcurrent: 99,
      }),
    ).toEqual({
      defaultDirectory: '/tmp/Downloads',
      keepHistoryDays: 30,
      maxConcurrent: 5,
      theme: 'dark',
    });
  });
});
