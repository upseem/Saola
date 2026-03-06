import { spawn } from 'node:child_process';
import { StringDecoder } from 'node:string_decoder';

function sanitizeOutputTemplate(value) {
  return value.replace(/[<>:"/\\|?*\u0000-\u001F]/g, '_').trim();
}

function hasAudioTrack(format = {}) {
  return (
    (format.audioExt && format.audioExt !== 'none') ||
    (format.acodec && format.acodec !== 'none')
  );
}

function hasVideoTrack(format = {}) {
  return (
    (format.vcodec && format.vcodec !== 'none') ||
    (!format.vcodec && format.resolution && format.resolution !== 'audio')
  );
}

function normalizeFormatEntry(format = {}) {
  return {
    ...format,
    hasAudio: hasAudioTrack(format),
    hasVideo: hasVideoTrack(format),
  };
}

function parseResolutionWeight(format = {}) {
  const resolution = String(format.resolution || '');
  const matched = resolution.match(/(\d{3,4})$/);
  return matched ? Number.parseInt(matched[1], 10) : 0;
}

function findFormat(formats = [], formatId) {
  return formats.find((format) => format.formatId === formatId || format.format_id === formatId);
}

function selectDownloadFormat({ formatId = '', formatSelection, formats = [], mode }) {
  if (mode === 'audio') {
    const selectedFormat = formatSelection || findFormat(formats, formatId);
    if (formatId && !selectedFormat && /audio|best/i.test(formatId)) {
      return {
        formatId,
        hasAudio: true,
        hasVideo: false,
        isRecommended: false,
      };
    }

    if (selectedFormat?.hasAudio && !selectedFormat?.hasVideo) {
      return {
        formatId,
        hasAudio: true,
        hasVideo: false,
        isRecommended: false,
      };
    }

    return {
      formatId: 'bestaudio/best',
      hasAudio: true,
      hasVideo: false,
      isRecommended: true,
    };
  }

  const normalizedFormats = formats.map(normalizeFormatEntry);
  const selectedFormat = formatSelection || findFormat(normalizedFormats, formatId);

  if (selectedFormat && formatId) {
    if (selectedFormat.hasVideo && !selectedFormat.hasAudio) {
      return {
        formatId: `${formatId}+bestaudio/best`,
        hasAudio: true,
        hasVideo: true,
        isRecommended: false,
      };
    }

    return {
      formatId,
      hasAudio: Boolean(selectedFormat.hasAudio),
      hasVideo: Boolean(selectedFormat.hasVideo),
      isRecommended: false,
    };
  }

  if (formatId) {
    return {
      formatId,
      hasAudio: formatId.includes('+') || formatId === 'best',
      hasVideo: true,
      isRecommended: false,
    };
  }

  const preferredMuxedFormat = normalizedFormats
    .filter((format) => format.hasAudio && format.hasVideo)
    .sort((left, right) => parseResolutionWeight(right) - parseResolutionWeight(left))[0];

  if (preferredMuxedFormat) {
    return {
      formatId: preferredMuxedFormat.formatId,
      hasAudio: true,
      hasVideo: true,
      isRecommended: true,
    };
  }

  return {
    formatId: 'bestvideo+bestaudio/best',
    hasAudio: true,
    hasVideo: true,
    isRecommended: true,
  };
}

function buildInspectArguments(url) {
  return ['--dump-single-json', '--no-warnings', '--skip-download', url];
}

function buildDownloadArguments(request) {
  const selectedFormat = selectDownloadFormat(request);
  const outputTemplate = request.title
    ? `${sanitizeOutputTemplate(request.title)} [%(id)s].%(ext)s`
    : '%(title)s [%(id)s].%(ext)s';

  const args = [
    '--newline',
    '--no-warnings',
    '--continue',
    '--progress-template',
    'download:%(progress._percent_str)s|%(progress.downloaded_bytes)s|%(progress.total_bytes_estimate)s|%(progress.eta)s|%(progress.speed)s|%(info._filename)s',
  ];

  if (request.ffmpegPath) {
    args.push('--ffmpeg-location', request.ffmpegPath);
  }

  if (request.mode === 'audio') {
    args.push('-x', '--audio-format', 'mp3');
  }

  if (selectedFormat.formatId) {
    args.push('-f', selectedFormat.formatId);
  }

  if (request.includeMetadata) {
    args.push('--add-metadata');
  }

  if (request.includeThumbnail) {
    args.push('--write-thumbnail');
  }

  if (request.includeSubtitles) {
    args.push('--write-subs', '--write-auto-subs', '--sub-langs', 'all,-live_chat');
  }

  args.push('-P', request.directory, '-o', outputTemplate, request.url);

  return args;
}

function parseProgressLine(line) {
  if (!line.startsWith('download:')) {
    return null;
  }

  const parts = line.slice('download:'.length).split('|');
  if (parts.length < 6) {
    return null;
  }

  return {
    eta: parts[3],
    fileName: parts[5],
    percent: Number.parseFloat(parts[0].replace('%', '').trim()),
    speed: parts[4],
    total: parts[2],
    transferred: parts[1],
  };
}

function createProcessReader(stream, onLine) {
  const decoder = new StringDecoder('utf8');
  let buffer = '';

  function flushBuffer() {
    buffer += decoder.end();
    if (buffer.trim()) {
      onLine(buffer.trim());
    }
    buffer = '';
  }

  stream.on('data', (chunk) => {
    buffer += decoder.write(chunk);
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      if (line.trim()) {
        onLine(line.trim());
      }
    }
  });

  stream.on('end', flushBuffer);
  stream.on('close', flushBuffer);
}

function createYtDlpService({ binaryPath, ffmpegPath = '', spawnImpl = spawn }) {
  async function inspect(url) {
    return new Promise((resolve, reject) => {
      const child = spawnImpl(binaryPath, buildInspectArguments(url), {
        windowsHide: true,
      });

      let stdout = '';
      let stderr = '';

      child.stdout?.on('data', (chunk) => {
        stdout += chunk.toString();
      });

      child.stderr?.on('data', (chunk) => {
        stderr += chunk.toString();
      });

      child.once('error', reject);
      child.once('close', (code) => {
        if (code !== 0) {
          reject(new Error(stderr.trim() || `yt-dlp exited with code ${code}`));
          return;
        }

        try {
          resolve(JSON.parse(stdout));
        } catch (error) {
          reject(error);
        }
      });
    });
  }

  function download(request, callbacks = {}) {
    const child = spawnImpl(
      binaryPath,
      buildDownloadArguments({
        ...request,
        ffmpegPath,
      }),
      {
      windowsHide: true,
      },
    );
    let stderrBuffer = '';
    let lastOutputLine = '';

    child.stderr?.on('data', (chunk) => {
      stderrBuffer += chunk.toString();
    });

    createProcessReader(child.stdout, (line) => {
      lastOutputLine = line;
      const progress = parseProgressLine(line);
      if (progress) {
        callbacks.onProgress?.(progress);
      } else {
        callbacks.onLog?.(line);
      }
    });

    createProcessReader(child.stderr, (line) => {
      stderrBuffer = stderrBuffer ? `${stderrBuffer}\n${line}` : line;
      lastOutputLine = line;
      const progress = parseProgressLine(line);
      if (progress) {
        callbacks.onProgress?.(progress);
      } else {
        callbacks.onLog?.(line);
      }
    });

    const completion = new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('close', (code) => {
        if (code === 0) {
          resolve();
          return;
        }

        reject(
          new Error(stderrBuffer.trim() || lastOutputLine || `yt-dlp exited with code ${code}`),
        );
      });
    });

    return {
      child,
      completion,
      kill(signal = 'SIGTERM') {
        if (!child.killed) {
          child.kill(signal);
        }
      },
    };
  }

  return {
    binaryPath,
    download,
    inspect,
  };
}

export {
  buildDownloadArguments,
  buildInspectArguments,
  createYtDlpService,
  parseProgressLine,
  selectDownloadFormat,
};
