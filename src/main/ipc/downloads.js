import { CHANNELS } from '../../shared/channels.js';

function registerDownloadIpc({ ipcMain, manager, onWindowRequest }) {
  ipcMain.handle(CHANNELS.downloads.list, () => manager.listTasks());
  ipcMain.handle(CHANNELS.downloads.settingsGet, () => manager.getSettings());
  ipcMain.handle(CHANNELS.downloads.inspect, (_event, url) => manager.inspectMedia(url));
  ipcMain.handle(CHANNELS.downloads.create, (_event, request) => manager.createTask(request));
  ipcMain.handle(CHANNELS.downloads.pause, (_event, taskId) => manager.pauseTask(taskId));
  ipcMain.handle(CHANNELS.downloads.resume, (_event, taskId) => manager.resumeTask(taskId));
  ipcMain.handle(CHANNELS.downloads.cancel, (_event, taskId) => manager.cancelTask(taskId));
  ipcMain.handle(CHANNELS.downloads.remove, (_event, taskId) => manager.removeTask(taskId));
  ipcMain.handle(CHANNELS.downloads.settingsUpdate, (_event, settings) =>
    manager.updateSettings(settings),
  );

  manager.on('tasks-updated', (tasks) => {
    onWindowRequest()?.webContents.send(CHANNELS.downloads.tasksUpdated, tasks);
  });

  manager.on('settings-updated', (settings) => {
    onWindowRequest()?.webContents.send(CHANNELS.downloads.settingsUpdate, settings);
  });

  manager.on('task-log', (payload) => {
    onWindowRequest()?.webContents.send(CHANNELS.downloads.taskLog, payload);
  });
}

export { registerDownloadIpc };
