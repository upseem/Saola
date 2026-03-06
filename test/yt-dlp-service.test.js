import { EventEmitter } from 'node:events';
import { describe, expect, test } from 'vitest';

const {
  buildDownloadArguments,
  buildInspectArguments,
  createYtDlpService,
  parseProgressLine,
  selectDownloadFormat,
} = require('../src/main/services/yt-dlp-service');

describe('buildInspectArguments', () => {
  test('builds metadata inspection command', () => {
    expect(buildInspectArguments('https://example.com/watch?v=1')).toEqual([
      '--dump-single-json',
      '--no-warnings',
      '--skip-download',
      'https://example.com/watch?v=1',
    ]);
  });
});

describe('buildDownloadArguments', () => {
  test('builds audio download command with optional assets', () => {
    expect(
      buildDownloadArguments({
        directory: '/tmp/Downloads',
        ffmpegPath: '/tmp/bin/ffmpeg',
        formatId: 'bestaudio',
        includeMetadata: true,
        includeSubtitles: true,
        includeThumbnail: true,
        mode: 'audio',
        title: 'Sample',
        url: 'https://example.com/watch?v=1',
      }),
    ).toEqual(
      expect.arrayContaining([
        '--newline',
        '--no-warnings',
        '--continue',
        '--ffmpeg-location',
        '/tmp/bin/ffmpeg',
        '-x',
        '--audio-format',
        'mp3',
        '--add-metadata',
        '--write-thumbnail',
        '--write-subs',
        '--write-auto-subs',
        '--sub-langs',
        'all,-live_chat',
        '-P',
        '/tmp/Downloads',
        '-o',
        'Sample [%(id)s].%(ext)s',
        'https://example.com/watch?v=1',
      ]),
    );
  });

  test('falls back to bestaudio for audio mode when format id is incompatible', () => {
    expect(
      buildDownloadArguments({
        directory: '/tmp/Downloads',
        formatId: '137',
        includeMetadata: false,
        includeSubtitles: false,
        includeThumbnail: false,
        mode: 'audio',
        title: '',
        url: 'https://example.com/watch?v=1',
      }),
    ).toEqual(expect.arrayContaining(['-f', 'bestaudio/best']));
  });

  test('prefers format selector for video downloads', () => {
    expect(
      buildDownloadArguments({
        directory: '/tmp/Downloads',
        formatId: '137+140',
        includeMetadata: false,
        includeSubtitles: false,
        includeThumbnail: false,
        mode: 'video',
        title: '',
        url: 'https://example.com/watch?v=1',
      }),
    ).toEqual(expect.arrayContaining(['-f', '137+140']));
  });

  test('combines silent video formats with best available audio', () => {
    expect(
      buildDownloadArguments({
        directory: '/tmp/Downloads',
        formatId: '137',
        formatSelection: {
          hasAudio: false,
          hasVideo: true,
        },
        includeMetadata: false,
        includeSubtitles: false,
        includeThumbnail: false,
        mode: 'video',
        title: '',
        url: 'https://example.com/watch?v=1',
      }),
    ).toEqual(expect.arrayContaining(['-f', '137+bestaudio/best']));
  });
});

describe('selectDownloadFormat', () => {
  test('prefers muxed video formats for recommended video choice', () => {
    expect(
      selectDownloadFormat({
        formatId: '',
        formats: [
          { audioExt: 'none', formatId: '137', resolution: '1920x1080', vcodec: 'avc1' },
          { audioExt: 'm4a', formatId: '22', resolution: '1280x720', vcodec: 'avc1' },
        ],
        mode: 'video',
      }),
    ).toEqual({
      formatId: '22',
      hasAudio: true,
      hasVideo: true,
      isRecommended: true,
    });
  });

  test('returns bestaudio for audio mode by default', () => {
    expect(
      selectDownloadFormat({
        formatId: '',
        formats: [{ audioExt: 'm4a', formatId: '140', resolution: 'audio', vcodec: 'none' }],
        mode: 'audio',
      }),
    ).toEqual({
      formatId: 'bestaudio/best',
      hasAudio: true,
      hasVideo: false,
      isRecommended: true,
    });
  });
});

describe('parseProgressLine', () => {
  test('extracts structured progress fields', () => {
    expect(
      parseProgressLine(
        'download:56.2|12.4MiB|22.1MiB|00:14|3.1MiB/s|video.mp4',
      ),
    ).toEqual({
      eta: '00:14',
      fileName: 'video.mp4',
      percent: 56.2,
      speed: '3.1MiB/s',
      transferred: '12.4MiB',
      total: '22.1MiB',
    });
  });

  test('returns null for unrelated output', () => {
    expect(parseProgressLine('Deleting original file')).toBeNull();
  });
});

describe('createYtDlpService', () => {
  test('preserves stderr details when download fails', async () => {
    const spawnImpl = () => {
      const child = new EventEmitter();
      child.stdout = new EventEmitter();
      child.stderr = new EventEmitter();
      child.killed = false;
      child.kill = () => {
        child.killed = true;
      };

      queueMicrotask(() => {
        child.stderr.emit('data', Buffer.from('HTTP Error 403: Forbidden'));
        child.emit('close', 1);
      });

      return child;
    };

    const service = createYtDlpService({
      binaryPath: '/tmp/yt-dlp',
      spawnImpl,
    });

    const runtime = service.download({
      directory: '/tmp/Downloads',
      mode: 'video',
      url: 'https://example.com/watch?v=1',
    });

    await expect(runtime.completion).rejects.toThrow('HTTP Error 403: Forbidden');
  });
});
