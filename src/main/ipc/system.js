import { dialog, shell } from 'electron';

import { CHANNELS } from '../../shared/channels.js';

function registerSystemIpc({ ipcMain, getWindow }) {
  ipcMain.handle(CHANNELS.system.selectDirectory, async () => {
    const window = getWindow();
    const result = await dialog.showOpenDialog(window, {
      properties: ['createDirectory', 'openDirectory'],
      title: '选择下载目录',
    });

    if (result.canceled || result.filePaths.length === 0) {
      return '';
    }

    return result.filePaths[0];
  });

  ipcMain.handle(CHANNELS.system.showItemInFolder, async (_event, targetPath) => {
    if (!targetPath) {
      return false;
    }

    shell.showItemInFolder(targetPath);
    return true;
  });
}

export { registerSystemIpc };
