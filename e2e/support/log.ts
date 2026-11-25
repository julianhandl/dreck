import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DATA_DIR } from './data-dir';

const LOG = join(DATA_DIR, 'server.log');
const TIMEOUT_MS = 5_000;

async function read(file: string): Promise<string> {
  return readFile(file, 'utf8').catch(() => '');
}

/**
 * Path (`/setup/<token>` or `/reset/<token>`, for `page.goto`) of the newest link in the server
 * log that no earlier call returned. The log is written asynchronously, so it polls briefly.
 */
export async function readLink(kind: 'setup' | 'reset'): Promise<string> {
  const seen = join(DATA_DIR, `last-${kind}-link`);
  const pattern = new RegExp(`https?://\\S+?(/${kind}/[A-Za-z0-9_-]+)`, 'g');
  const deadline = Date.now() + TIMEOUT_MS;
  while (Date.now() < deadline) {
    const found = [...(await read(LOG)).matchAll(pattern)].at(-1)?.[1];
    if (found && found !== (await read(seen))) {
      await writeFile(seen, found);
      return found;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`No new ${kind} link in ${LOG}`);
}
