import fs from 'node:fs/promises';
import path from 'node:path';

import { DEFAULT_SETTINGS, normalizeSettings } from '../../shared/validators.js';

const RESUMABLE_STATUSES = new Set(['paused', 'queued', 'running']);

function normalizePersistedTask(task) {
  if (!RESUMABLE_STATUSES.has(task.status)) {
    return task;
  }

  return {
    ...task,
    error: '应用重启后中断，可重试继续下载。',
    status: 'interrupted',
  };
}

function createDefaultState() {
  return {
    settings: { ...DEFAULT_SETTINGS },
    tasks: [],
  };
}

function createTaskStore(stateFile) {
  async function load() {
    try {
      const content = await fs.readFile(stateFile, 'utf8');
      const parsed = JSON.parse(content);

      return {
        settings: normalizeSettings(parsed.settings),
        tasks: Array.isArray(parsed.tasks)
          ? parsed.tasks.map(normalizePersistedTask)
          : [],
      };
    } catch (error) {
      if (error.code === 'ENOENT') {
        return createDefaultState();
      }

      throw error;
    }
  }

  async function save(state) {
    await fs.mkdir(path.dirname(stateFile), { recursive: true });
    await fs.writeFile(
      stateFile,
      JSON.stringify(
        {
          settings: normalizeSettings(state.settings),
          tasks: Array.isArray(state.tasks) ? state.tasks : [],
        },
        null,
        2,
      ),
      'utf8',
    );
  }

  return {
    load,
    save,
    stateFile,
  };
}

export { createTaskStore, createDefaultState };
