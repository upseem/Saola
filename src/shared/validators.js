export const DEFAULT_SETTINGS = {
  defaultDirectory: '',
  keepHistoryDays: 30,
  maxConcurrent: 2,
  theme: 'dark',
};

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function validateMediaUrl(url) {
  if (!url || typeof url !== 'string') {
    return false;
  }

  try {
    const parsedUrl = new URL(url);
    return ['http:', 'https:'].includes(parsedUrl.protocol);
  } catch {
    return false;
  }
}

export function normalizeSettings(settings = {}) {
  return {
    defaultDirectory:
      typeof settings.defaultDirectory === 'string'
        ? settings.defaultDirectory
        : DEFAULT_SETTINGS.defaultDirectory,
    keepHistoryDays: Number.isFinite(settings.keepHistoryDays)
      ? clamp(Number(settings.keepHistoryDays), 1, 365)
      : DEFAULT_SETTINGS.keepHistoryDays,
    maxConcurrent: Number.isFinite(settings.maxConcurrent)
      ? clamp(Number(settings.maxConcurrent), 1, 5)
      : DEFAULT_SETTINGS.maxConcurrent,
    theme:
      settings.theme === 'light' ? 'light' : DEFAULT_SETTINGS.theme,
  };
}

export function validateDownloadRequest(request = {}) {
  if (!validateMediaUrl(request.url)) {
    throw new Error('请输入有效的媒体链接');
  }

  if (!['audio', 'video'].includes(request.mode)) {
    throw new Error('下载类型无效');
  }

  if (!request.directory || typeof request.directory !== 'string') {
    throw new Error('请选择下载目录');
  }

  return {
    directory: request.directory,
    formatId: typeof request.formatId === 'string' ? request.formatId : '',
    formatSelection:
      request.formatSelection && typeof request.formatSelection === 'object'
        ? {
            formatId:
              typeof request.formatSelection.formatId === 'string'
                ? request.formatSelection.formatId
                : '',
            hasAudio: Boolean(request.formatSelection.hasAudio),
            hasVideo: Boolean(request.formatSelection.hasVideo),
          }
        : null,
    includeMetadata: Boolean(request.includeMetadata),
    includeSubtitles: Boolean(request.includeSubtitles),
    includeThumbnail: Boolean(request.includeThumbnail),
    mode: request.mode,
    title: typeof request.title === 'string' ? request.title.trim() : '',
    url: request.url.trim(),
  };
}
