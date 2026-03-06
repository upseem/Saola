import { randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';

import {
  normalizeSettings,
  validateDownloadRequest,
  validateMediaUrl,
} from '../../shared/validators.js';
import { selectDownloadFormat } from './yt-dlp-service.js';

function createDownloadManager({ service, store, now = () => new Date().toISOString() }) {
  const emitter = new EventEmitter();
  const tasks = new Map();
  const runtimes = new Map();
  let initialized = false;
  let settings = normalizeSettings();

  function serializeTask(task) {
    const { runtime, ...persistedTask } = task;
    return persistedTask;
  }

  function listTasks() {
    return [...tasks.values()]
      .map(serializeTask)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }

  async function persist() {
    await store.save({
      settings,
      tasks: listTasks(),
    });
  }

  function emitTasksUpdated() {
    emitter.emit('tasks-updated', listTasks());
  }

  async function commitTaskUpdate(task, changes, options = {}) {
    Object.assign(task, changes, { updatedAt: now() });

    if (options.persist !== false) {
      await persist();
    }

    emitTasksUpdated();
    return serializeTask(task);
  }

  function getActiveCount() {
    return [...tasks.values()].filter((task) => task.status === 'running').length;
  }

  function pruneHistory() {
    const keepDurationMs = settings.keepHistoryDays * 24 * 60 * 60 * 1000;
    const nowValue = Date.now();

    for (const [taskId, task] of tasks.entries()) {
      if (['queued', 'running', 'paused'].includes(task.status)) {
        continue;
      }

      const updatedAt = Date.parse(task.updatedAt || task.createdAt);
      if (Number.isNaN(updatedAt)) {
        continue;
      }

      if (nowValue - updatedAt > keepDurationMs) {
        tasks.delete(taskId);
      }
    }
  }

  async function pumpQueue() {
    if (!initialized) {
      return;
    }

    while (getActiveCount() < settings.maxConcurrent) {
      const nextTask = [...tasks.values()]
        .filter((task) => task.status === 'queued')
        .sort((left, right) => left.createdAt.localeCompare(right.createdAt))[0];

      if (!nextTask) {
        break;
      }

      await startTask(nextTask);
    }
  }

  function normalizeMediaInfo(metadata) {
    const formats = Array.isArray(metadata.formats)
      ? metadata.formats
          .filter((format) => format.format_id)
          .map((format) => ({
            acodec: format.acodec ?? '',
            audioExt: format.audio_ext ?? '',
            ext: format.ext ?? '',
            fileSize: format.filesize ?? format.filesize_approx ?? null,
            formatId: format.format_id,
            hasAudio:
              (format.audio_ext && format.audio_ext !== 'none') ||
              (format.acodec && format.acodec !== 'none'),
            hasVideo:
              (format.vcodec && format.vcodec !== 'none') ||
              (!(format.vcodec && format.vcodec === 'none') &&
                [format.width, format.height].some(Boolean)),
            note: format.format_note ?? '',
            resolution:
              format.resolution ||
              [format.width, format.height].filter(Boolean).join('x') ||
              'audio',
            vcodec: format.vcodec ?? '',
          }))
      : [];

    const recommendedVideo = selectDownloadFormat({
      formats,
      mode: 'video',
    });

    return {
      duration: metadata.duration ?? null,
      extractor: metadata.extractor_key ?? metadata.extractor ?? '',
      formats,
      id: metadata.id ?? '',
      recommendedVideoFormatId: recommendedVideo.formatId,
      thumbnail: metadata.thumbnail ?? '',
      title: metadata.title ?? metadata.fulltitle ?? '未命名媒体',
      uploader: metadata.uploader ?? metadata.channel ?? '',
      url: metadata.webpage_url ?? '',
    };
  }

  async function startTask(task) {
    if (task.status !== 'queued') {
      return serializeTask(task);
    }

    await commitTaskUpdate(task, { error: '', status: 'running' });

    const runtime = service.download(task.request, {
      onLog(line) {
        task.lastLogLine = line;
        emitter.emit('task-log', { id: task.id, line });
      },
      onProgress(progress) {
        Object.assign(task, {
          eta: progress.eta,
          fileName: progress.fileName,
          percent: progress.percent,
          speed: progress.speed,
          total: progress.total,
          transferred: progress.transferred,
          updatedAt: now(),
        });

        emitTasksUpdated();
      },
    });

    runtimes.set(task.id, runtime);

    runtime.completion
      .then(async () => {
        runtimes.delete(task.id);
        await commitTaskUpdate(task, {
          completedAt: now(),
          error: '',
          percent: 100,
          status: 'completed',
        });
        await pumpQueue();
      })
      .catch(async (error) => {
        runtimes.delete(task.id);

        if (task.status === 'paused' || task.status === 'cancelled') {
          await persist();
          emitTasksUpdated();
          await pumpQueue();
          return;
        }

        await commitTaskUpdate(task, {
          error: error.message || '下载失败',
          status: 'failed',
        });
        await pumpQueue();
      });

    return serializeTask(task);
  }

  async function initialize() {
    const state = await store.load();
    settings = normalizeSettings(state.settings);

    for (const task of state.tasks ?? []) {
      tasks.set(task.id, {
        ...task,
        createdAt: task.createdAt ?? now(),
        error: task.error ?? '',
        percent: task.percent ?? 0,
        updatedAt: task.updatedAt ?? now(),
      });
    }

    pruneHistory();
    initialized = true;
    await persist();
    emitTasksUpdated();
    emitter.emit('settings-updated', settings);

    return {
      settings,
      tasks: listTasks(),
    };
  }

  async function inspectMedia(url) {
    if (!validateMediaUrl(url)) {
      throw new Error('请输入有效的媒体链接');
    }

    return normalizeMediaInfo(await service.inspect(url));
  }

  async function createTask(request) {
    const normalizedRequest = validateDownloadRequest(request);
    const timestamp = now();
    const task = {
      createdAt: timestamp,
      error: '',
      eta: '',
      fileName: '',
      id: randomUUID(),
      mode: normalizedRequest.mode,
      percent: 0,
      request: normalizedRequest,
      speed: '',
      status: 'queued',
      title: normalizedRequest.title || normalizedRequest.url,
      total: '',
      transferred: '',
      updatedAt: timestamp,
      url: normalizedRequest.url,
    };

    tasks.set(task.id, task);
    await persist();
    emitTasksUpdated();
    await pumpQueue();

    return serializeTask(task);
  }

  async function updateSettings(nextSettings) {
    settings = normalizeSettings({
      ...settings,
      ...nextSettings,
    });
    pruneHistory();
    await persist();
    emitter.emit('settings-updated', settings);
    await pumpQueue();
    return settings;
  }

  async function pauseTask(taskId) {
    const task = tasks.get(taskId);
    const runtime = runtimes.get(taskId);

    if (!task || task.status !== 'running' || !runtime) {
      return null;
    }

    task.status = 'paused';
    runtime.kill();
    await persist();
    emitTasksUpdated();

    return serializeTask(task);
  }

  async function cancelTask(taskId) {
    const task = tasks.get(taskId);
    const runtime = runtimes.get(taskId);

    if (!task) {
      return null;
    }

    task.status = 'cancelled';
    task.error = '';

    if (runtime) {
      runtime.kill();
    }

    await persist();
    emitTasksUpdated();
    await pumpQueue();

    return serializeTask(task);
  }

  async function resumeTask(taskId) {
    const task = tasks.get(taskId);
    if (!task || !['failed', 'interrupted', 'paused'].includes(task.status)) {
      return null;
    }

    await commitTaskUpdate(task, {
      error: '',
      percent: 0,
      status: 'queued',
    });
    await pumpQueue();

    return serializeTask(task);
  }

  async function removeTask(taskId) {
    const task = tasks.get(taskId);
    if (!task) {
      return false;
    }

    if (task.status === 'running') {
      await cancelTask(taskId);
    }

    tasks.delete(taskId);
    await persist();
    emitTasksUpdated();
    return true;
  }

  function getTask(taskId) {
    const task = tasks.get(taskId);
    return task ? serializeTask(task) : null;
  }

  function getSettings() {
    return settings;
  }

  return {
    cancelTask,
    createTask,
    getSettings,
    getTask,
    initialize,
    inspectMedia,
    listTasks,
    on: emitter.on.bind(emitter),
    once: emitter.once.bind(emitter),
    pauseTask,
    removeTask,
    resumeTask,
    updateSettings,
  };
}

export { createDownloadManager };
