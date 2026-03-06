import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';

const { createTaskStore } = require('../src/main/store/task-store');

const tempDirs = [];

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map(async (tempDir) => {
      await fs.rm(tempDir, { force: true, recursive: true });
    }),
  );
});

async function createTempDir() {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'saola-store-'));
  tempDirs.push(tempDir);
  return tempDir;
}

describe('task-store', () => {
  test('returns defaults when state file is missing', async () => {
    const tempDir = await createTempDir();
    const store = createTaskStore(path.join(tempDir, 'state.json'));

    await expect(store.load()).resolves.toEqual({
      settings: {
        defaultDirectory: '',
        keepHistoryDays: 30,
        maxConcurrent: 2,
        theme: 'dark',
      },
      tasks: [],
    });
  });

  test('persists settings and restores interrupted tasks', async () => {
    const tempDir = await createTempDir();
    const store = createTaskStore(path.join(tempDir, 'state.json'));

    await store.save({
      settings: {
        defaultDirectory: '/tmp/Downloads',
        keepHistoryDays: 14,
        maxConcurrent: 3,
        theme: 'light',
      },
      tasks: [
        {
          id: 'task-1',
          mode: 'video',
          status: 'running',
          title: 'Demo',
          url: 'https://example.com/watch?v=1',
        },
      ],
    });

    await expect(store.load()).resolves.toEqual({
      settings: {
        defaultDirectory: '/tmp/Downloads',
        keepHistoryDays: 14,
        maxConcurrent: 3,
        theme: 'light',
      },
      tasks: [
        {
          error: '应用重启后中断，可重试继续下载。',
          id: 'task-1',
          mode: 'video',
          status: 'interrupted',
          title: 'Demo',
          url: 'https://example.com/watch?v=1',
        },
      ],
    });
  });
});
