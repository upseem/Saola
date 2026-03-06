import { contextBridge, ipcRenderer } from 'electron';

import { CHANNELS } from '../shared/channels.js';

function subscribe(channel, callback) {
  const listener = (_event, payload) => {
    callback(payload);
  };

  ipcRenderer.on(channel, listener);

  return () => {
    ipcRenderer.removeListener(channel, listener);
  };
}

contextBridge.exposeInMainWorld('saola', {
  downloads: {
    cancel(taskId) {
      return ipcRenderer.invoke(CHANNELS.downloads.cancel, taskId);
    },
    create(request) {
      return ipcRenderer.invoke(CHANNELS.downloads.create, request);
    },
    getSettings() {
      return ipcRenderer.invoke(CHANNELS.downloads.settingsGet);
    },
    inspect(url) {
      return ipcRenderer.invoke(CHANNELS.downloads.inspect, url);
    },
    list() {
      return ipcRenderer.invoke(CHANNELS.downloads.list);
    },
    onTaskLog(callback) {
      return subscribe(CHANNELS.downloads.taskLog, callback);
    },
    onTasksUpdated(callback) {
      return subscribe(CHANNELS.downloads.tasksUpdated, callback);
    },
    onSettingsUpdated(callback) {
      return subscribe(CHANNELS.downloads.settingsUpdate, callback);
    },
    pause(taskId) {
      return ipcRenderer.invoke(CHANNELS.downloads.pause, taskId);
    },
    remove(taskId) {
      return ipcRenderer.invoke(CHANNELS.downloads.remove, taskId);
    },
    resume(taskId) {
      return ipcRenderer.invoke(CHANNELS.downloads.resume, taskId);
    },
    updateSettings(settings) {
      return ipcRenderer.invoke(CHANNELS.downloads.settingsUpdate, settings);
    },
  },
  system: {
    selectDirectory() {
      return ipcRenderer.invoke(CHANNELS.system.selectDirectory);
    },
    showItemInFolder(targetPath) {
      return ipcRenderer.invoke(CHANNELS.system.showItemInFolder, targetPath);
    },
  },
});
