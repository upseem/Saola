import fs from 'node:fs/promises';
import path from 'node:path';

function createLogger(logsDir) {
  const logFile = path.join(logsDir, 'saola.log');

  async function write(level, message) {
    const line = `[${new Date().toISOString()}] [${level}] ${message}\n`;
    await fs.mkdir(logsDir, { recursive: true });
    await fs.appendFile(logFile, line, 'utf8');
  }

  return {
    async error(message) {
      await write('ERROR', message);
    },
    async info(message) {
      await write('INFO', message);
    },
    logFile,
  };
}

export { createLogger };
