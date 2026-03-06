const fs = require('node:fs/promises');
const path = require('node:path');

function getTargetVendorEntries(platform, arch) {
  if (platform === 'darwin') {
    if (!['arm64', 'x64'].includes(arch)) {
      throw new Error(`Unsupported macOS arch: ${arch}`);
    }

    return [
      {
        sourceRelativePath: path.join('mac', 'universal', 'yt-dlp'),
        targetFileName: 'yt-dlp',
      },
      {
        sourceRelativePath: path.join('mac', arch, 'ffmpeg'),
        targetFileName: 'ffmpeg',
      },
    ];
  }

  if (platform === 'win32') {
    if (arch !== 'x64') {
      throw new Error(`Unsupported Windows arch: ${arch}`);
    }

    return [
      {
        sourceRelativePath: path.join('win', 'x64', 'yt-dlp.exe'),
        targetFileName: 'yt-dlp.exe',
      },
      {
        sourceRelativePath: path.join('win', 'x64', 'ffmpeg.exe'),
        targetFileName: 'ffmpeg.exe',
      },
    ];
  }

  throw new Error(`Unsupported target platform: ${platform}`);
}

function getTargetVendorRelativePaths(platform, arch) {
  return getTargetVendorEntries(platform, arch).map((entry) => entry.sourceRelativePath);
}

function getResourcesDirectory(buildPath, platform, productName) {
  if (platform === 'darwin') {
    return path.join(buildPath, `${productName}.app`, 'Contents', 'Resources');
  }

  return path.join(buildPath, 'resources');
}

async function stageVendorBinaries({
  arch,
  buildPath,
  platform,
  productName,
  projectDir,
}) {
  const resourcesDir = getResourcesDirectory(buildPath, platform, productName);
  const packagedBinDir = path.join(resourcesDir, 'bin');
  const sourceRoot = path.join(projectDir, 'vendor', 'bin');

  await fs.rm(packagedBinDir, { force: true, recursive: true });
  await fs.mkdir(packagedBinDir, { recursive: true });

  for (const entry of getTargetVendorEntries(platform, arch)) {
    await fs.copyFile(
      path.join(sourceRoot, entry.sourceRelativePath),
      path.join(packagedBinDir, entry.targetFileName),
    );
  }
}

module.exports = {
  getResourcesDirectory,
  getTargetVendorEntries,
  getTargetVendorRelativePaths,
  stageVendorBinaries,
};
