import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

export type Config = {
  port: number;
  dataDir: string;
  /** `DRECK_PUBLIC_URL` without trailing slash, unset if empty. */
  publicUrl?: string;
};

type Env = Record<string, string | undefined>;

/** Empty strings count as unset, so compose's `${VAR:-}` behaves like a missing variable. */
function fromEnv(env: Env, name: string): string | undefined {
  const value = env[name];
  return value === '' ? undefined : value;
}

/** Server configuration: CLI flag before environment variable before default. */
export function loadConfig(args: string[], env: Env): Config {
  const { values } = parseArgs({
    args,
    options: {
      'data-dir': { type: 'string' },
      port: { type: 'string' },
    },
  });

  const portText = values.port ?? fromEnv(env, 'DRECK_PORT') ?? '3000';
  const port = Number(portText);
  if (!/^\d+$/.test(portText) || port < 1 || port > 65535) {
    throw new Error(`Port must be a number from 1 to 65535, got "${portText}"`);
  }

  return {
    port,
    dataDir: resolve(values['data-dir'] ?? fromEnv(env, 'DRECK_DATA_DIR') ?? '/data'),
    publicUrl: parsePublicUrl(fromEnv(env, 'DRECK_PUBLIC_URL')),
  };
}

/** `http(s)://host[:port]` without path (E17); a trailing `/` is removed. */
function parsePublicUrl(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const invalid = new Error(
    `DRECK_PUBLIC_URL must be an http(s) URL without a path, got "${value}"`,
  );
  if (!URL.canParse(value)) throw invalid;
  const url = new URL(value);
  const bare = /^https?:\/\/[^/?#]+\/?$/i.test(value);
  if (!['http:', 'https:'].includes(url.protocol) || !bare) throw invalid;
  return value.replace(/\/$/, '');
}

/** E02: the Instance Secret is gone; old compose files may still set the variables. */
export function ignoredSecretWarning(env: Env): string | undefined {
  if (
    fromEnv(env, 'DRECK_SECRET') === undefined &&
    fromEnv(env, 'DRECK_SECRET_FILE') === undefined
  ) {
    return undefined;
  }
  return 'DRECK_SECRET and DRECK_SECRET_FILE are no longer used and are ignored.';
}
