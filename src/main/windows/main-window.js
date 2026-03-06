import path from 'node:path';
import { BrowserWindow } from 'electron';

function createMainWindow() {
  const window = new BrowserWindow({
    height: 920,
    minHeight: 780,
    minWidth: 1180,
    show: false,
    title: 'Saola',
    width: 1320,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  window.once('ready-to-show', () => {
    window.show();
  });

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    window.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    window.loadFile(path.join(__dirname, '..', 'renderer', MAIN_WINDOW_VITE_NAME, 'index.html'));
  }

  return window;
}

export { createMainWindow };
