import { describe, expect, test, vi } from 'vitest';

const { createDownloadManager } = require('../src/main/services/download-manager');

function createDeferred() {
  let resolve;
  let reject;

  const promise = new Promise((nextResolve, nextReject) => {
    resolve = nextResolve;
    reject = nextReject;
  });

  return { promise, reject, resolve };
}

describe('download-manager', () => {
  test('queues tasks when concurrency limit is reached', async () => {
    const downloads = [];
    const firstDeferred = createDeferred();
    const secondDeferred = createDeferred();

    const manager = createDownloadManager({
      service: {
        download(request, callbacks) {
          const deferred = downloads.length === 0 ? firstDeferred : secondDeferred;
          downloads.push({ callbacks, request });

          return {
            child: { killed: false, kill() {} },
            completion: deferred.promise,
            kill() {},
          };
        },
        inspect: async () => ({}),
      },
      store: {
        async load() {
          return {
            settings: {
              defaultDirectory: '/tmp/Downloads',
              keepHistoryDays: 30,
              maxConcurrent: 1,
              theme: 'dark',
            },
            tasks: [],
          };
        },
        async save() {},
      },
    });

    await manager.initialize();

    const firstTask = await manager.createTask({
      directory: '/tmp/Downloads',
      mode: 'video',
      url: 'https://example.com/watch?v=1',
    });
    const secondTask = await manager.createTask({
      directory: '/tmp/Downloads',
      mode: 'audio',
      url: 'https://example.com/watch?v=2',
    });

    expect(manager.getTask(firstTask.id).status).toBe('running');
    expect(manager.getTask(secondTask.id).status).toBe('queued');

    firstDeferred.resolve();
    await vi.waitFor(() => {
      expect(manager.getTask(firstTask.id).status).toBe('completed');
      expect(manager.getTask(secondTask.id).status).toBe('running');
    });

    secondDeferred.resolve();
    await vi.waitFor(() => {
      expect(manager.getTask(secondTask.id).status).toBe('completed');
    });
  });

  test('prunes old finished tasks based on keepHistoryDays', async () => {
    const manager = createDownloadManager({
      now: () => '2026-03-06T00:00:00.000Z',
      service: {
        download() {
          throw new Error('not needed');
        },
        inspect: async () => ({}),
      },
      store: {
        async load() {
          return {
            settings: {
              defaultDirectory: '/tmp/Downloads',
              keepHistoryDays: 7,
              maxConcurrent: 1,
              theme: 'dark',
            },
            tasks: [
              {
                createdAt: '2026-02-01T00:00:00.000Z',
                id: 'old-task',
                mode: 'video',
                status: 'completed',
                title: 'Old',
                updatedAt: '2026-02-01T00:00:00.000Z',
                url: 'https://example.com/old',
              },
              {
                createdAt: '2026-03-05T00:00:00.000Z',
                id: 'fresh-task',
                mode: 'video',
                status: 'completed',
                title: 'Fresh',
                updatedAt: '2026-03-05T00:00:00.000Z',
                url: 'https://example.com/fresh',
              },
            ],
          };
        },
        async save() {},
      },
    });

    const state = await manager.initialize();

    expect(state.tasks.map((task) => task.id)).toEqual(['fresh-task']);
  });
});
