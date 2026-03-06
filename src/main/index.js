import fs from 'node:fs/promises';
import path from 'node:path';
import { accessSync, constants } from 'node:fs';
import { app, ipcMain } from 'electron';
import electronSquirrelStartup from 'electron-squirrel-startup';

import { registerDownloadIpc } from './ipc/downloads.js';
import { registerSystemIpc } from './ipc/system.js';
import { createDownloadManager } from './services/download-manager.js';
import { createYtDlpService } from './services/yt-dlp-service.js';
import { createTaskStore } from './store/task-store.js';
import { createLogger } from './utils/logger.js';
import {
  getAppStatePaths,
  resolveFfmpegBinaryPath,
  resolveYtDlpBinaryPath,
} from './utils/paths.js';
import { createMainWindow } from './windows/main-window.js';

if (electronSquirrelStartup) {
  app.quit();
}

let mainWindow = null;
let downloadManager = null;
let logger = null;

async function ensureWritableDirectories(paths) {
  await Promise.all(
    [paths.cookiesDir, paths.logsDir, paths.tempDir].map((directory) =>
      fs.mkdir(directory, { recursive: true }),
    ),
  );
}

function ensureBinaryExecutable(binaryPath) {
  try {
    accessSync(binaryPath, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

async function bootstrap() {
  const appStatePaths = getAppStatePaths(app.getPath('userData'));
  await ensureWritableDirectories(appStatePaths);

  logger = createLogger(appStatePaths.logsDir);

  const binaryPath = resolveYtDlpBinaryPath({
    appPath: app.getAppPath(),
    arch: process.arch,
    isPackaged: app.isPackaged,
    platform: process.platform,
    resourcesPath: process.resourcesPath,
  });
  const ffmpegPath = resolveFfmpegBinaryPath({
    appPath: app.getAppPath(),
    arch: process.arch,
    isPackaged: app.isPackaged,
    platform: process.platform,
    resourcesPath: process.resourcesPath,
  });

  const store = createTaskStore(appStatePaths.stateFile);
  const service = createYtDlpService({ binaryPath, ffmpegPath });
  downloadManager = createDownloadManager({ service, store });

  const initialState = await downloadManager.initialize();
  if (!initialState.settings.defaultDirectory) {
    await downloadManager.updateSettings({
      defaultDirectory: path.join(app.getPath('downloads'), 'Saola'),
    });
  }

  registerDownloadIpc({
    ipcMain,
    manager: downloadManager,
    onWindowRequest: () => mainWindow,
  });
  registerSystemIpc({
    getWindow: () => mainWindow,
    ipcMain,
  });

  if (ensureBinaryExecutable(binaryPath)) {
    await logger.info(`yt-dlp binary ready: ${binaryPath}`);
  } else {
    await logger.error(
      `yt-dlp binary missing or not executable: ${binaryPath}. Run "npm run download:yt-dlp".`,
    );
  }

  if (ensureBinaryExecutable(ffmpegPath)) {
    await logger.info(`ffmpeg binary ready: ${ffmpegPath}`);
  } else {
    await logger.error(`ffmpeg binary missing or not executable: ${ffmpegPath}.`);
  }

  mainWindow = createMainWindow();
}

app.whenReady().then(async () => {
  await bootstrap();

  app.on('activate', async () => {
    if (mainWindow === null) {
      mainWindow = createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('browser-window-created', (_event, window) => {
  window.on('closed', () => {
    if (window === mainWindow) {
      mainWindow = null;
    }
  });
});
