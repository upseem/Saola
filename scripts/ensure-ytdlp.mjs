import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getTargetVendorRelativePaths } from './vendor-binaries.cjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function parseTarget(argv) {
  let platform = process.env.SAOLA_TARGET_PLATFORM || process.platform;
  let arch = process.env.SAOLA_TARGET_ARCH || process.arch;

  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--platform' && argv[index + 1]) {
      platform = argv[index + 1];
      index += 1;
      continue;
    }

    if (argv[index] === '--arch' && argv[index + 1]) {
      arch = argv[index + 1];
      index += 1;
    }
  }

  return { arch, platform };
}

async function main() {
  const { arch, platform } = parseTarget(process.argv.slice(2));
  const requiredBinaries = getTargetVendorRelativePaths(platform, arch).map((relativePath) =>
    path.join(rootDir, 'vendor', 'bin', relativePath),
  );
  const missing = [];

  for (const binaryPath of requiredBinaries) {
    try {
      await fs.access(binaryPath);
    } catch {
      missing.push(binaryPath);
    }
  }

  if (missing.length === 0) {
    return;
  }

  console.error('缺少以下 vendor 二进制文件:');
  for (const binaryPath of missing) {
    console.error(`- ${binaryPath}`);
  }
  console.error(
    `请先补齐目标 ${platform}/${arch} 所需的 vendor 二进制，或先运行对应的 download 脚本。`,
  );
  process.exitCode = 1;
}

main();
