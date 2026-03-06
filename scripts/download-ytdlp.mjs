import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const defaultVersion = process.env.YT_DLP_VERSION || '2026.03.03';

const TARGETS = {
  darwin: {
    asset: 'yt-dlp_macos',
    destination: path.join(rootDir, 'vendor', 'bin', 'mac', 'universal', 'yt-dlp'),
  },
  win32: {
    asset: 'yt-dlp.exe',
    destination: path.join(rootDir, 'vendor', 'bin', 'win', 'x64', 'yt-dlp.exe'),
  },
};

function parseTargets(argv) {
  const requested = [];
  let version = defaultVersion;

  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--platform' && argv[index + 1]) {
      requested.push(argv[index + 1]);
      index += 1;
    }
    if (argv[index] === '--version' && argv[index + 1]) {
      version = argv[index + 1];
      index += 1;
    }
  }

  return {
    targets: requested.length > 0 ? requested : [process.platform],
    version,
  };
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

    const downloadUrl = `https://github.com/yt-dlp/yt-dlp/releases/download/${version}/${config.asset}`;
    await downloadFile(downloadUrl, config.destination);

    if (target !== 'win32') {
      await fs.chmod(config.destination, 0o755);
    }

    console.log(`yt-dlp ${version} 已下载到 ${config.destination}`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
