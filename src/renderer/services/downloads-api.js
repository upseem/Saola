function getApi() {
  if (!window.saola) {
    throw new Error('Saola preload API 不可用');
  }

  return window.saola;
}

export const downloadsApi = {
  cancel(taskId) {
    return getApi().downloads.cancel(taskId);
  },
  create(request) {
    return getApi().downloads.create(request);
  },
  getSettings() {
    return getApi().downloads.getSettings();
  },
  inspect(url) {
    return getApi().downloads.inspect(url);
  },
  list() {
    return getApi().downloads.list();
  },
  onSettingsUpdated(callback) {
    return getApi().downloads.onSettingsUpdated(callback);
  },
  onTaskLog(callback) {
    return getApi().downloads.onTaskLog(callback);
  },
  onTasksUpdated(callback) {
    return getApi().downloads.onTasksUpdated(callback);
  },
  pause(taskId) {
    return getApi().downloads.pause(taskId);
  },
  remove(taskId) {
    return getApi().downloads.remove(taskId);
  },
  resume(taskId) {
    return getApi().downloads.resume(taskId);
  },
  updateSettings(settings) {
    return getApi().downloads.updateSettings(settings);
  },
};

export const systemApi = {
  selectDirectory() {
    return getApi().system.selectDirectory();
  },
  showItemInFolder(targetPath) {
    return getApi().system.showItemInFolder(targetPath);
  },
};
