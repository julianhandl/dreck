import { describe, expect, test } from 'bun:test';
import { resolve } from 'node:path';
import { ignoredSecretWarning, loadConfig } from './config';

describe('loadConfig', () => {
  test('defaults fit the image', () => {
    expect(loadConfig([], {})).toEqual({ port: 3000, dataDir: '/data', publicUrl: undefined });
  });

  test('environment variables override defaults', () => {
    const config = loadConfig([], { DRECK_PORT: '8080', DRECK_DATA_DIR: 'relative/dir' });
    expect(config).toEqual({
      port: 8080,
      dataDir: resolve('relative/dir'),
      publicUrl: undefined,
    });
  });

  test('CLI flags override environment variables', () => {
    const config = loadConfig(['--port', '4000', '--data-dir', '/srv/dreck'], {
      DRECK_PORT: '8080',
      DRECK_DATA_DIR: '/elsewhere',
    });
    expect(config.port).toBe(4000);
    expect(config.dataDir).toBe('/srv/dreck');
  });

  test('empty variables count as unset', () => {
    const config = loadConfig([], { DRECK_PORT: '', DRECK_PUBLIC_URL: '' });
    expect(config.port).toBe(3000);
    expect(config.publicUrl).toBeUndefined();
  });

  test.each(['abc', '0', '65536', '30.5', '-1'])('port "%s" aborts', (port) => {
    expect(() => loadConfig([], { DRECK_PORT: port })).toThrow('Port must be');
  });

  test('T-AUTH-17 DRECK_PUBLIC_URL is taken over, a trailing slash is removed', () => {
    const env = (DRECK_PUBLIC_URL: string): Record<string, string> => ({ DRECK_PUBLIC_URL });
    expect(loadConfig([], env('https://dreck.example')).publicUrl).toBe('https://dreck.example');
    expect(loadConfig([], env('https://dreck.example/')).publicUrl).toBe('https://dreck.example');
    expect(loadConfig([], env('http://192.168.1.5:8080')).publicUrl).toBe(
      'http://192.168.1.5:8080',
    );
  });

  test.each(['https://x/pfad', 'https://x/pfad/', 'ftp://x', 'dreck.example', 'https://x?a=1'])(
    'T-AUTH-17 DRECK_PUBLIC_URL "%s" aborts',
    (value) => {
      expect(() => loadConfig([], { DRECK_PUBLIC_URL: value })).toThrow(
        `DRECK_PUBLIC_URL must be an http(s) URL without a path, got "${value}"`,
      );
    },
  );
});

describe('ignoredSecretWarning', () => {
  test('T-AUTH-18 DRECK_SECRET or DRECK_SECRET_FILE: no error, warning', () => {
    const warning = 'DRECK_SECRET and DRECK_SECRET_FILE are no longer used and are ignored.';
    expect(() => loadConfig([], { DRECK_SECRET: 'x', DRECK_SECRET_FILE: '/f' })).not.toThrow();
    expect(ignoredSecretWarning({ DRECK_SECRET: 'x' })).toBe(warning);
    expect(ignoredSecretWarning({ DRECK_SECRET_FILE: '/f' })).toBe(warning);
  });

  test('no warning without the variables', () => {
    expect(ignoredSecretWarning({ DRECK_SECRET: '' })).toBeUndefined();
  });
});
