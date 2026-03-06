import path from 'node:path';

const EXECUTABLE_NAMES = {
  ffmpeg: {
    darwin: 'ffmpeg',
    win32: 'ffmpeg.exe',
  },
  'yt-dlp': {
    darwin: 'yt-dlp',
    win32: 'yt-dlp.exe',
  },
};

function getPlatformDir(platform = process.platform) {
  if (platform === 'darwin') {
    return 'mac';
  }

  if (platform === 'win32') {
    return 'win';
  }

  return platform;
}

function getBundledBinaryRelativePath(
  binaryName,
  platform = process.platform,
  arch = process.arch,
  isPackaged = false,
) {
  const executableName =
    EXECUTABLE_NAMES[binaryName]?.[platform] ??
    EXECUTABLE_NAMES[binaryName]?.darwin ??
    binaryName;

  if (isPackaged) {
    return executableName;
  }

  if (platform === 'darwin') {
    if (binaryName === 'yt-dlp') {
      return path.join('mac', 'universal', executableName);
    }

    return path.join('mac', arch, executableName);
  }

  if (platform === 'win32') {
    return path.join('win', arch, executableName);
  }

  return path.join(getPlatformDir(platform), executableName);
}

function resolveBundledBinaryPath({
  appPath,
  binaryName,
  arch = process.arch,
  isPackaged,
  platform = process.platform,
  resourcesPath,
}) {
  const baseDir = isPackaged
    ? path.join(resourcesPath, 'bin')
    : path.join(appPath, 'vendor', 'bin');

  return path.join(
    baseDir,
    getBundledBinaryRelativePath(binaryName, platform, arch, isPackaged),
  );
}

function resolveYtDlpBinaryPath({
  appPath,
  arch = process.arch,
  isPackaged,
  platform = process.platform,
  resourcesPath,
}) {
  return resolveBundledBinaryPath({
    appPath,
    arch,
    binaryName: 'yt-dlp',
    isPackaged,
    platform,
    resourcesPath,
  });
}

function resolveFfmpegBinaryPath({
  appPath,
  arch = process.arch,
  isPackaged,
  platform = process.platform,
  resourcesPath,
}) {
  return resolveBundledBinaryPath({
    appPath,
    arch,
    binaryName: 'ffmpeg',
    isPackaged,
    platform,
    resourcesPath,
  });
}

function getAppStatePaths(userDataPath) {
  return {
    cookiesDir: path.join(userDataPath, 'cookies'),
    logsDir: path.join(userDataPath, 'logs'),
    stateFile: path.join(userDataPath, 'state.json'),
    tempDir: path.join(userDataPath, 'temp'),
  };
}

export {
  getAppStatePaths,
  getBundledBinaryRelativePath,
  getPlatformDir,
  resolveBundledBinaryPath,
  resolveFfmpegBinaryPath,
  resolveYtDlpBinaryPath,
};
