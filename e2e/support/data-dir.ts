import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Data directory of the e2e server; fresh per run. Shared by the config and `log.ts`. */
export const DATA_DIR = join(tmpdir(), 'dreck-e2e');
