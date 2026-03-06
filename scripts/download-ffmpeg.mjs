import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const defaultVersion = process.env.FFMPEG_VERSION || '8.0.1';

const TARGETS = {
  'darwin:arm64': {
    asset: 'ffmpeg-osx-arm64.zip',
    destination: path.join(rootDir, 'vendor', 'bin', 'mac', 'arm64', 'ffmpeg'),
    executableName: 'ffmpeg',
  },
  'darwin:x64': {
    asset: 'ffmpeg-osx-x64.zip',
    destination: path.join(rootDir, 'vendor', 'bin', 'mac', 'x64', 'ffmpeg'),
    executableName: 'ffmpeg',
  },
  'win32:x64': {
    asset: 'ffmpeg-windows-x64.zip',
    destination: path.join(rootDir, 'vendor', 'bin', 'win', 'x64', 'ffmpeg.exe'),
    executableName: 'ffmpeg.exe',
  },
};

function parseTargets(argv) {
  const requested = [];
  let version = defaultVersion;
  let currentPlatform = '';

  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--platform' && argv[index + 1]) {
      currentPlatform = argv[index + 1];
      index += 1;
      continue;
    }
    if (argv[index] === '--arch' && argv[index + 1]) {
      if (!currentPlatform) {
        throw new Error('请先传入 --platform 再指定 --arch');
      }

      requested.push(`${currentPlatform}:${argv[index + 1]}`);
      index += 1;
      continue;
    }
    if (argv[index] === '--version' && argv[index + 1]) {
      version = argv[index + 1];
      index += 1;
    }
  }

  return {
    targets:
      requested.length > 0
        ? requested
        : process.platform === 'darwin'
          ? ['darwin:arm64']
          : ['win32:x64'],
    version,
  };
}

async function extractExecutableFromZip(zipPath, executableName) {
  const { spawn } = await import('node:child_process');

  return new Promise((resolve, reject) => {
    const child = spawn('python3', [
      '-c',
      `
import sys, zipfile
archive = zipfile.ZipFile(sys.argv[1])
matches = [name for name in archive.namelist() if name.endswith('/' + sys.argv[2]) or name == sys.argv[2]]
if not matches:
    raise SystemExit('missing executable')
sys.stdout.buffer.write(archive.read(matches[0]))
      `.trim(),
      zipPath,
      executableName,
    ]);

    const chunks = [];
    let stderr = '';

    child.stdout.on('data', (chunk) => chunks.push(chunk));
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.once('error', reject);
    child.once('close', (code) => {
      if (code !== 0) {
        reject(new Error(stderr.trim() || `extract failed with code ${code}`));
        return;
      }

      resolve(Buffer.concat(chunks));
    });
  });
}

async function downloadFile(url, destination) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`下载失败: ${response.status} ${response.statusText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await fs.writeFile(destination, Buffer.from(arrayBuffer));
}

async function main() {
  const { targets, version } = parseTargets(process.argv.slice(2));

  for (const target of targets) {
    const config = TARGETS[target];
    if (!config) {
      throw new Error(`暂不支持的平台: ${target}`);
    }

    const archivePath = path.join(
      os.tmpdir(),
      `saola-${process.pid}-${target}-${config.asset}`,
    );
    const downloadUrl = `https://github.com/Tyrrrz/FFmpegBin/releases/download/${version}/${config.asset}`;

    try {
      await downloadFile(downloadUrl, archivePath);
      const binary = await extractExecutableFromZip(archivePath, config.executableName);
      await fs.mkdir(path.dirname(config.destination), { recursive: true });
      await fs.writeFile(config.destination, binary);

      if (!target.startsWith('win32')) {
        await fs.chmod(config.destination, 0o755);
      }

      console.log(`ffmpeg ${version} 已下载到 ${config.destination}`);
    } finally {
      await fs.rm(archivePath, { force: true });
    }
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
